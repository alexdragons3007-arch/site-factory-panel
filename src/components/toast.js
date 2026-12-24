export function mountToast(container) {
  let timer;
  return {
    show(message, type = 'success') {
      clearTimeout(timer);
      container.textContent = message;
      container.className = `toast toast-${type} visible`;
      timer = setTimeout(() => container.classList.remove('visible'), 3600);
    },
  };
}
