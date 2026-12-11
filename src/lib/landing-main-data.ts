export interface MainVenue { id: string; name: string; zone: string; theme: string; time: string; capacity: string; image: string; desc: string; }
export interface MainFaq { q: string; a: string; }
export interface MainMoment { id: string; handle: string; caption: string; likes: number; image: string; }
export interface MainScheduleItem { id: string; time: string; track: string; title: string; speaker: string; location: string; }


export const DEFAULT_VENUES: MainVenue[] = [
  {
    "id": "v1",
    "name": "Timber Courtyard Pavilion",
    "zone": "North Woods",
    "theme": "Keynotes",
    "time": "09:30 – 18:00",
    "capacity": "320 Seats",
    "image": "/landing-main/pavilion.jpg",
    "desc": "Sun-drenched cedar and glass architectural pavilion hosting FutureForward keynotes and panels."
  },
  {
    "id": "v2",
    "name": "Botanical Art Atelier",
    "zone": "Meadow Studio",
    "theme": "Workshops",
    "time": "11:00 – 17:00",
    "capacity": "48 Benches",
    "image": "/landing-main/workshop.jpg",
    "desc": "Hands-on studio loft for tactile workshops, ceramic glazing, and small-group roundtables."
  },
  {
    "id": "v3",
    "name": "Lakeside Cedar Pier",
    "zone": "Bluewater Cove",
    "theme": "Fireside",
    "time": "13:30 – 19:30",
    "capacity": "Open Deck",
    "image": "/landing-main/lakeside.jpg",
    "desc": "Tranquil waterside boardwalk and dock for intimate fireside chats and golden-hour acoustics."
  },
  {
    "id": "v4",
    "name": "Woven Light Totem Plaza",
    "zone": "Twilight Lawn",
    "theme": "Installations",
    "time": "18:30 – 22:00",
    "capacity": "Open Lawn",
    "image": "/landing-main/lanterns.jpg",
    "desc": "Illuminated overhead woven ribbon canopy and sculptural light totems for evening conversations."
  },
  {
    "id": "v5",
    "name": "Riverbend Amphitheater",
    "zone": "North Woods",
    "theme": "Keynotes",
    "time": "16:00 – 20:00",
    "capacity": "450 Seats",
    "image": "/landing-main/hero.jpg",
    "desc": "Grass-terraced natural amphitheater nestled along the river for plenary gatherings."
  },
  {
    "id": "v6",
    "name": "Sculpture & Clay Terrace",
    "zone": "Meadow Studio",
    "theme": "Installations",
    "time": "10:00 – 18:00",
    "capacity": "Open Walk",
    "image": "/landing-main/workshop.jpg",
    "desc": "Open-air gallery trail connecting the studio loft to the riverside walking paths."
  }
];

export const DEFAULT_MOMENTS: MainMoment[] = [
  {
    "id": "m1",
    "handle": "@gatherly.app",
    "caption": "Twilight ribbon canopy glowing over FutureForward Lawn",
    "likes": 248,
    "image": "/landing-main/lanterns.jpg"
  },
  {
    "id": "m2",
    "handle": "@studio.hannah",
    "caption": "Morning workshops inside the Botanical Art Atelier",
    "likes": 192,
    "image": "/landing-main/workshop.jpg"
  },
  {
    "id": "m3",
    "handle": "@river.wanderer",
    "caption": "Calm fireside conversations on the Lakeside Cedar Pier",
    "likes": 315,
    "image": "/landing-main/lakeside.jpg"
  },
  {
    "id": "m4",
    "handle": "@arch.daily",
    "caption": "Sunlight streaming through the Timber Courtyard Pavilion",
    "likes": 274,
    "image": "/landing-main/pavilion.jpg"
  },
  {
    "id": "m5",
    "handle": "@futureforward",
    "caption": "Full riverside campus ready for 800 thoughtful guests",
    "likes": 419,
    "image": "/landing-main/hero.jpg"
  }
];

export const DEFAULT_SCHEDULE: MainScheduleItem[] = [
  {
    "id": "s1",
    "time": "09:30 AM",
    "track": "Keynote",
    "title": "Opening Reflections: Designing the Next Chapter",
    "speaker": "Maya Linwood & Gatherly Team",
    "location": "Timber Courtyard Pavilion"
  },
  {
    "id": "s2",
    "time": "11:15 AM",
    "track": "Workshop",
    "title": "Tactile Community Spaces & Botanical Craft Studio",
    "speaker": "Hannah Cho · Atelier Lead",
    "location": "Botanical Art Atelier"
  },
  {
    "id": "s3",
    "time": "02:00 PM",
    "track": "Fireside",
    "title": "Honest Conversations: Calm Technology & Human Rituals",
    "speaker": "Devon Patel & Elena Rostova",
    "location": "Lakeside Cedar Pier"
  },
  {
    "id": "s4",
    "time": "04:30 PM",
    "track": "Workshop",
    "title": "Zero-Spreadsheet Event Operations with Gatherly",
    "speaker": "Samir Kapoor · Product",
    "location": "Timber Courtyard Pavilion"
  },
  {
    "id": "s5",
    "time": "06:45 PM",
    "track": "Fireside",
    "title": "Twilight Ribbon Lighting & Acoustic Closing Gathering",
    "speaker": "Riverbend Ensemble",
    "location": "Woven Light Totem Plaza"
  }
];