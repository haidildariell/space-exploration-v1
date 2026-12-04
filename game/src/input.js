// Keyboard and mouse state: a plain object the game loop polls each frame, plus
// one-shot action flags (scan, interact, chart) that the loop consumes and clears.

export function createInput() {
  const input = {
    thrust: false, brake: false, turnLeft: false, turnRight: false,
    scanPressed: false, interactPressed: false, chartHeld: false,
    restartPressed: false, mouseX: 0, mouseY: 0,
  };

  const down = (event) => {
    switch (event.code) {
      case 'ArrowUp': case 'KeyW': input.thrust = true; event.preventDefault(); break;
      case 'ArrowDown': case 'KeyS': input.brake = true; event.preventDefault(); break;
      case 'ArrowLeft': case 'KeyA': input.turnLeft = true; break;
      case 'ArrowRight': case 'KeyD': input.turnRight = true; break;
      case 'KeyE': input.scanPressed = true; break;
      case 'KeyF': case 'Enter': input.interactPressed = true; break;
      case 'KeyM': case 'Tab': input.chartHeld = true; event.preventDefault(); break;
      case 'KeyR': input.restartPressed = true; break;
    }
  };
  const up = (event) => {
    switch (event.code) {
      case 'ArrowUp': case 'KeyW': input.thrust = false; break;
      case 'ArrowDown': case 'KeyS': input.brake = false; break;
      case 'ArrowLeft': case 'KeyA': input.turnLeft = false; break;
      case 'ArrowRight': case 'KeyD': input.turnRight = false; break;
      case 'KeyM': case 'Tab': input.chartHeld = false; break;
    }
  };

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('mousemove', (event) => {
    input.mouseX = event.clientX;
    input.mouseY = event.clientY;
  });
  window.addEventListener('mousedown', () => { input.interactPressed = true; });
  return input;
}

export function consume(input, flag) {
  const value = input[flag];
  input[flag] = false;
  return value;
}
