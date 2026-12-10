import { type ContactPayload, postContactMessage } from './api';

export function attachContactHandler(
	form: HTMLFormElement,
	nameInput: HTMLInputElement,
	emailInput: HTMLInputElement,
	msgInput: HTMLTextAreaElement,
	submitBtn: HTMLButtonElement,
	feedback: HTMLElement,
	onDone?: () => void
): void {
	form.addEventListener('submit', async (event: SubmitEvent) => {
		event.preventDefault();

		const payload: ContactPayload = {
			name: nameInput.value.trim(),
			email: emailInput.value.trim(),
			message: msgInput.value.trim()
		};

		const errClass = 'font-semibold text-crimson';
		const pendingClass = 'font-semibold text-cobalt';
		const okClass = 'font-semibold text-mint';

		if (!payload.name || !payload.email || !payload.message) {
			feedback.className = errClass;
			feedback.textContent = 'Completá nombre, email y mensaje.';
			return;
		}

		submitBtn.disabled = true;
		feedback.className = pendingClass;
		feedback.textContent = 'Enviando...';

		try {
			await postContactMessage(payload);
			feedback.className = okClass;
			feedback.textContent = 'Mensaje enviado correctamente.';
			form.reset();
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Error al enviar';
			feedback.className = errClass;
			feedback.textContent = `Error: ${message}`;
		} finally {
			submitBtn.disabled = false;
			onDone?.();
		}
	});
}
