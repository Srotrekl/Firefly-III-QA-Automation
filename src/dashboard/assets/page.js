// Theme switch and tooltips of the trend charts. The page is complete without this script.
const root = document.documentElement;
const toggle = document.getElementById('theme-toggle');
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function currentTheme() {
  return root.dataset.theme ?? (systemDark.matches ? 'dark' : 'light');
}

function labelToggle() {
  toggle.textContent = currentTheme() === 'dark' ? 'Light theme' : 'Dark theme';
}

if (toggle) {
  toggle.addEventListener('click', () => {
    root.dataset.theme = currentTheme() === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('theme', root.dataset.theme);
    } catch {
      // the choice then lasts only until the page is closed
    }
    labelToggle();
  });
  systemDark.addEventListener('change', labelToggle);
  labelToggle();
  toggle.hidden = false;
}

for (const plot of document.querySelectorAll('[data-chart]')) {
  const dots = [...plot.querySelectorAll('.dot')];
  const tooltip = plot.querySelector('.tooltip');
  let selected = dots.length - 1;

  function show(index) {
    selected = Math.min(Math.max(index, 0), dots.length - 1);
    const dot = dots[selected];
    if (!dot) {
      return;
    }
    for (const other of dots) {
      other.classList.toggle('dot-selected', other === dot);
    }
    tooltip.textContent = dot.dataset.label;
    tooltip.hidden = false;
    const x = (Number(dot.dataset.x) / 100) * plot.clientWidth;
    const left = Math.min(
      Math.max(x - tooltip.offsetWidth / 2, 0),
      plot.clientWidth - tooltip.offsetWidth,
    );
    tooltip.style.left = `${left}px`;
  }

  function hide() {
    tooltip.hidden = true;
    for (const dot of dots) {
      dot.classList.remove('dot-selected');
    }
  }

  function showNearest(event) {
    const box = plot.getBoundingClientRect();
    const percent = ((event.clientX - box.left) / box.width) * 100;
    const distance = (dot) => Math.abs(Number(dot.dataset.x) - percent);
    show(
      dots.reduce((best, dot, index) => (distance(dot) < distance(dots[best]) ? index : best), 0),
    );
  }

  plot.addEventListener('pointermove', showNearest);
  plot.addEventListener('pointerdown', showNearest);
  plot.addEventListener('pointerleave', hide);
  plot.addEventListener('focus', () => show(selected));
  plot.addEventListener('blur', hide);
  plot.addEventListener('keydown', (event) => {
    const moves = {
      ArrowLeft: selected - 1,
      ArrowRight: selected + 1,
      Home: 0,
      End: dots.length - 1,
    };
    if (event.key in moves) {
      event.preventDefault();
      show(moves[event.key]);
    } else if (event.key === 'Escape') {
      hide();
    }
  });
}
