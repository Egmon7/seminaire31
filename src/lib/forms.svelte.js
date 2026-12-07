import { tick } from 'svelte';

export function formUx() {
  const edited = $state({});
  let sending = $state(false);

  return {
    get sending() { return sending; },
    get touched() { return Object.keys(edited).length > 0; },
    error(errors, name) { return edited[name] ? '' : errors?.[name] ?? ''; },
    oninput(ev) { const n = ev.target?.name; if (n) edited[n] = true; },
    submit() {
      sending = true;
      return async ({ update, formElement }) => {
        await update({ reset: false });
        for (const k of Object.keys(edited)) delete edited[k];
        sending = false;
        await tick();
        formElement.querySelector('[aria-invalid="true"]')?.focus();
      };
    },
  };
}
