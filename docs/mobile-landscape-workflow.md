# Mobile Landscape Workflow

## Goal

Browser games often need a landscape playfield even when the phone is held vertically.

## Template Policy

- Keep gameplay logic independent from CSS layout.
- Use a floating joystick for touch movement.
- Avoid direct reliance on raw canvas coordinates inside game logic.
- If you add raycasting or tap-to-world features, convert pointer coordinates through a dedicated helper.
- Test on iPhone Safari and Android Chrome before release.

## Checklist

- Portrait phone shows a usable landscape experience.
- Touch direction matches movement direction.
- UI does not overlap safe areas.
- PC windows below 768px show unsupported UI.
- Canvas and UI resize cleanly after orientation change.
