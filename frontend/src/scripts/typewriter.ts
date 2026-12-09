import { appendLine } from './dom';

export interface TypedLineSpec {
	text: string;
	className?: string;
}

export interface TypeSegment {
	element: HTMLElement;
	text: string;
	beforeType?: () => void;
}

interface ActiveTask {
	flush: () => void;
	cancel: () => void;
}

export interface TypewriterController {
	typeLine: (container: HTMLElement, text: string, className?: string) => Promise<void>;
	typeLines: (container: HTMLElement, lines: readonly TypedLineSpec[]) => Promise<void>;
	typeSegments: (segments: readonly TypeSegment[]) => Promise<void>;
	flush: () => void;
	cancel: () => void;
}

const FRAME_MS = 12;
const TARGET_STEPS_PER_SEGMENT = 14;

function prefersReducedMotion(): boolean {
	return (
		typeof window !== 'undefined' &&
		typeof window.matchMedia === 'function' &&
		window.matchMedia('(prefers-reduced-motion: reduce)').matches
	);
}

function createCaret(): HTMLSpanElement {
	const caret = document.createElement('span');
	caret.setAttribute('aria-hidden', 'true');
	caret.className = 'ml-0.5 inline-block h-[13px] w-[7px] align-middle bg-dracula-purple';
	return caret;
}

/**
 * Streams text segments sequentially into terminal output elements with an active
 * Dracula caret, supporting instant completion (flush) on rapid commands and
 * full cancellation on clear.
 */
export function createTypewriter(onProgress?: () => void): TypewriterController {
	let activeTask: ActiveTask | null = null;
	let generation = 0;

	function flush(): void {
		if (!activeTask) return;
		const task = activeTask;
		activeTask = null;
		task.flush();
	}

	function cancel(): void {
		generation += 1;
		if (!activeTask) return;
		const task = activeTask;
		activeTask = null;
		task.cancel();
	}

	function typeSegments(segments: readonly TypeSegment[]): Promise<void> {
		const myGeneration = generation;
		if (segments.length === 0) {
			return Promise.resolve();
		}

		if (prefersReducedMotion()) {
			for (const segment of segments) {
				segment.beforeType?.();
				segment.element.textContent = segment.text;
			}
			onProgress?.();
			return Promise.resolve();
		}

		return new Promise<void>((resolve) => {
			let segIndex = 0;
			let charIndex = 0;
			let timerId: number | null = null;
			let settled = false;
			const caret = createCaret();

			const cleanup = () => {
				if (timerId !== null) {
					window.clearTimeout(timerId);
					timerId = null;
				}
				caret.remove();
			};

			const finishAllSync = () => {
				if (settled) return;
				settled = true;
				cleanup();
				if (activeTask === task) activeTask = null;
				for (let i = segIndex; i < segments.length; i += 1) {
					const seg = segments[i];
					if (i > segIndex || charIndex === 0) {
						seg.beforeType?.();
					}
					seg.element.textContent = seg.text;
				}
				onProgress?.();
				resolve();
			};

			const cancelTask = () => {
				if (settled) return;
				settled = true;
				cleanup();
				if (activeTask === task) activeTask = null;
				resolve();
			};

			const task: ActiveTask = {
				flush: finishAllSync,
				cancel: cancelTask
			};
			activeTask = task;

			const step = () => {
				if (settled || myGeneration !== generation) {
					cancelTask();
					return;
				}

				if (segIndex >= segments.length) {
					settled = true;
					cleanup();
					if (activeTask === task) activeTask = null;
					onProgress?.();
					resolve();
					return;
				}

				const seg = segments[segIndex];
				if (charIndex === 0) {
					seg.beforeType?.();
					seg.element.after(caret);
				}

				const charsPerTick = Math.max(1, Math.ceil(seg.text.length / TARGET_STEPS_PER_SEGMENT));
				charIndex = Math.min(seg.text.length, charIndex + charsPerTick);
				seg.element.textContent = seg.text.slice(0, charIndex);
				onProgress?.();

				if (charIndex >= seg.text.length) {
					segIndex += 1;
					charIndex = 0;
				}

				timerId = window.setTimeout(step, FRAME_MS);
			};

			step();
		});
	}

	async function typeLines(container: HTMLElement, lines: readonly TypedLineSpec[]): Promise<void> {
		if (lines.length === 0) return;

		const segments: TypeSegment[] = lines.map((spec) => {
			let mounted = false;
			const textEl = document.createElement('span');

			return {
				element: textEl,
				text: spec.text,
				beforeType: () => {
					if (mounted) return;
					mounted = true;
					const line = appendLine(container, '', spec.className);
					line.appendChild(textEl);
				}
			};
		});

		await typeSegments(segments);
	}

	async function typeLine(container: HTMLElement, text: string, className = ''): Promise<void> {
		await typeLines(container, [{ text, className }]);
	}

	return {
		typeLine,
		typeLines,
		typeSegments,
		flush,
		cancel
	};
}
