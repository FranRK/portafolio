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

		if (!payload.name || !payload.email || !payload.message) {
			feedback.className = 'err';
			feedback.textContent = 'Completá nombre, email y mensaje.';
			return;
		}

		submitBtn.disabled = true;
		feedback.className = 'warn';
		feedback.textContent = 'Enviando...';

		try {
			await postContactMessage(payload);
			feedback.className = 'ok';
			feedback.textContent = 'Mensaje enviado correctamente.';
			form.reset();
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Error al enviar';
			feedback.className = 'err';
			feedback.textContent = `Error: ${message}`;
		} finally {
			submitBtn.disabled = false;
			onDone?.();
		}
	});
}
