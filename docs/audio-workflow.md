# Audio Workflow

## Browser Rule

Most browsers block audio until the user interacts with the page.

## Template Policy

- Do not autoplay BGM on page load.
- Preload audio assets on mount.
- Unlock AudioContext after the first pointer or keyboard gesture.
- Keep BGM and SE settings separate.
- Save audio settings to localStorage.

## Recommended Assets

```txt
public/assets/audio/bgm.mp3
public/assets/audio/se_start.mp3
public/assets/audio/se_hit.mp3
```

## Checklist

- BGM starts only after user intent.
- SE still works on iPhone after tapping a button or the game screen.
- BGM/SE toggles persist after reload.
- Important SE is audible over BGM.
