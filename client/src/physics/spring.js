export function createSpring(initial = 0, stiffness = 320, damping = 26, mass = 1) {
  return {
    value: initial,
    velocity: 0,
    stiffness,
    damping,
    mass
  };
}

export function stepSpring(spring, target, dt) {
  const safeDt = Math.min(Math.max(dt, 0.0001), 0.05);
  const subStep = 1 / 120;
  let remaining = safeDt;

  while (remaining > 0) {
    const step = Math.min(remaining, subStep);
    const displacement = spring.value - target;
    const springForce = -spring.stiffness * displacement;
    const dampingForce = -spring.damping * spring.velocity;
    const acceleration = (springForce + dampingForce) / spring.mass;

    spring.velocity += acceleration * step;
    spring.value += spring.velocity * step;
    remaining -= step;
  }

  if (
    Math.abs(spring.value - target) < 0.0005 &&
    Math.abs(spring.velocity) < 0.001
  ) {
    spring.value = target;
    spring.velocity = 0;
  }

  return spring.value;
}
