import { type ContactPayload, postContactMessage } from './api';
import { getLanguage } from './i18n';

type FieldControl = HTMLInputElement | HTMLTextAreaElement;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function setFieldError(control: FieldControl, message: string | null): void {
	const wrapper = control.parentElement;
	if (!wrapper) return;

	const existing = wrapper.querySelector<HTMLElement>('[data-field-error]');
	if (!message) {
		control.removeAttribute('aria-invalid');
		control.classList.remove('is-invalid');
		existing?.remove();
		return;
	}

	control.setAttribute('aria-invalid', 'true');
	control.classList.add('is-invalid');

	const badge = existing ?? document.createElement('span');
	badge.setAttribute('data-field-error', 'true');
	badge.setAttribute('role', 'alert');
	badge.className = 'field-error-badge mt-1';
	badge.textContent = `! ${message}`;
	if (!existing) {
		wrapper.appendChild(badge);
	}
}

function validateFields(
	nameInput: HTMLInputElement,
	emailInput: HTMLInputElement,
	msgInput: HTMLTextAreaElement
): FieldControl | null {
	const isEn = getLanguage() === 'en';
	const name = nameInput.value.trim();
	const email = emailInput.value.trim();
	const message = msgInput.value.trim();

	let firstInvalid: FieldControl | null = null;

	if (!name) {
		setFieldError(nameInput, isEn ? 'Enter your name' : 'Completá tu nombre');
		firstInvalid ??= nameInput;
	} else {
		setFieldError(nameInput, null);
	}

	if (!email) {
		setFieldError(emailInput, isEn ? 'Enter your email' : 'Completá tu email');
		firstInvalid ??= emailInput;
	} else if (!EMAIL_PATTERN.test(email)) {
		setFieldError(emailInput, isEn ? 'Enter a valid email' : 'Ingresá un email válido');
		firstInvalid ??= emailInput;
	} else {
		setFieldError(emailInput, null);
	}

	if (!message) {
		setFieldError(msgInput, isEn ? 'Write a message' : 'Escribí un mensaje');
		firstInvalid ??= msgInput;
	} else {
		setFieldError(msgInput, null);
	}

	return firstInvalid;
}

export function attachContactHandler(
	form: HTMLFormElement,
	nameInput: HTMLInputElement,
	emailInput: HTMLInputElement,
	msgInput: HTMLTextAreaElement,
	submitBtn: HTMLButtonElement,
	feedback: HTMLElement,
	onDone?: () => void
): void {
	for (const control of [nameInput, emailInput, msgInput]) {
		control.addEventListener('input', () => {
			setFieldError(control, null);
			if (feedback.classList.contains('text-crimson')) {
				feedback.textContent = '';
			}
		});
	}

	form.addEventListener('submit', async (event: SubmitEvent) => {
		event.preventDefault();
		const isEn = getLanguage() === 'en';

		const errClass = 'font-semibold text-crimson';
		const pendingClass = 'font-semibold text-cobalt';
		const okClass = 'font-semibold text-mint';

		const firstInvalid = validateFields(nameInput, emailInput, msgInput);
		if (firstInvalid) {
			feedback.className = errClass;
			feedback.textContent = isEn
				? 'Please check the highlighted fields.'
				: 'Revisá los campos marcados.';
			firstInvalid.focus();
			onDone?.();
			return;
		}

		const payload: ContactPayload = {
			name: nameInput.value.trim(),
			email: emailInput.value.trim(),
			message: msgInput.value.trim()
		};

		submitBtn.disabled = true;
		feedback.className = pendingClass;
		feedback.textContent = isEn ? 'Sending...' : 'Enviando...';

		try {
			await postContactMessage(payload);
			feedback.className = okClass;
			feedback.textContent = isEn
				? 'Message sent successfully.'
				: 'Mensaje enviado correctamente.';
			form.reset();
			for (const control of [nameInput, emailInput, msgInput]) {
				setFieldError(control, null);
			}
		} catch (error) {
			const message = error instanceof Error ? error.message : isEn ? 'Send error' : 'Error al enviar';
			feedback.className = errClass;
			feedback.textContent = `Error: ${message}`;
		} finally {
			submitBtn.disabled = false;
			onDone?.();
		}
	});
}
