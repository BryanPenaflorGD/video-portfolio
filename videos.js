/* EDIT YOUR VIDEOS HERE
   type: "youtube" | "vimeo" | "file"
   id:   YouTube/Vimeo ID, or a path like "videos/clip.mp4" for type "file"
   thumb: optional image path like "images/clip.jpg" (leave "" to use the YouTube thumbnail or a colored card)
   duration: "m:ss" */
window.VIDEOS_DATA = [
    {"featured": true, "title": "Paider Cat Food", "category": "Pets", "year": 2026, "duration": "1:02", "type": "file", "id": "videos/paider.mp4", "thumb": ""},
  {"title": "Farooq Soban Enterprises", "category": "Transportation", "year": 2026, "duration": "0:46", "type": "file", "id": "videos/farooq.mp4", "thumb": ""},
  {"title": "Casa Fernandez Staycation", "category": "Travel", "year": 2026, "duration": "0:57", "type": "file", "id": "videos/casa.mp4", "thumb": "images/summer-trip.jpg"},
  {"title": "Delton Aire", "category": "Appliances", "year": 2026, "duration": "0:46", "type": "file", "id": "videos/delton.mp4", "thumb": "images/city-night.jpg"},
  {"title": "V-boys Korean Surplus", "category": "Appliances", "year": 2025, "duration": "0:12", "type": "file", "id": "videos/vboys.mp4", "thumb": ""},
  {"title": "Sir Prince Global Manpower Services", "category": "Outsourcing", "year": 2026, "duration": "0:37", "type": "file", "id": "videos/prince.mp4", "thumb": ""}
];

/* HERO BACKGROUND (all optional). Priority: video, then image, then the featured video's thumbnail, then a built-in glow.
   video: short muted looping clip, e.g. "videos/hero-loop.mp4" (keep it under ~8 MB)
   image: still shown while the video loads or if there is none, e.g. "images/hero.jpg" */
window.HERO = { video: "videos/intro-vid.mp4", image: "" };