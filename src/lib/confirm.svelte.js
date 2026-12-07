// Fenêtre de confirmation à la place de confirm() : le formulaire est retenu,
// puis renvoyé tel quel si on confirme.
export const ask = $state({ open: false, title: '', detail: '', label: 'Confirmer', danger: false });

let pending = null;
const approved = new WeakSet();

export function confirmFirst(title, { detail = '', label = 'Confirmer', danger = false, onsend } = {}) {
  return (input) => {
    const { formElement, submitter, cancel } = input;
    if (approved.has(formElement)) {
      approved.delete(formElement);
      return onsend?.(input);
    }
    cancel();
    pending = { form: formElement, submitter };
    Object.assign(ask, { open: true, title, detail, label, danger });
  };
}

export function answer(yes) {
  ask.open = false;
  const p = pending;
  pending = null;
  if (!yes || !p?.form.isConnected) return;
  approved.add(p.form);
  p.form.requestSubmit(p.submitter?.form === p.form ? p.submitter : undefined);
}
