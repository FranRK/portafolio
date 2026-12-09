export function isSafeExternalUrl(url: string): boolean {
	return url.startsWith('https://') || url.startsWith('http://');
}

export function isEditableTarget(target: EventTarget | null): boolean {
	if (!(target instanceof HTMLElement)) return false;
	const tag = target.tagName;
	return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function appendLine(parent: HTMLElement, text: string, className = ''): HTMLDivElement {
	const line = document.createElement('div');
	if (className) line.className = className;
	line.textContent = text;
	parent.appendChild(line);
	return line;
}

export function createSafeLink(href: string, label: string, className = ''): HTMLAnchorElement {
	const anchor = document.createElement('a');
	if (className) anchor.className = className;
	anchor.href = isSafeExternalUrl(href) ? href : '#';
	anchor.target = '_blank';
	anchor.rel = 'noopener noreferrer';
	anchor.textContent = label;
	return anchor;
}
