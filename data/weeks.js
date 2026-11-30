// data/weeks.js
// Newest week goes FIRST. To add a week, copy a whole { week: ... } block and paste it above.
// Per track:  title (needed), artist (optional),
//   ytm   = YouTube Music link (or just the id after v=). Gives the exact Play link + cover art.
//   cover = your own image path, optional (beats the YouTube thumbnail)
//   color = lime | maroon | cream | ink (sleeve colour when there is no cover)

window.WEEKS = [
  {
    week: 48,
    dates: "Nov 23 \u2013 Nov 29, 2026",
    note: "My end-sems are going on, but oh god, the urge to do everything else peaks right now too, and the latter wins.",
    tracks: [
      { title: "Pyar Ki Si", cover: "", color: "lime", ytm: "https://music.youtube.com/watch?v=vd8k5jWn0gc" },
      { title: "Sajan Sajan (Remix)", artist: "Abhishek Mehra", cover: "", color: "maroon", ytm: "https://music.youtube.com/watch?v=YW7Uc5_ixtM" },
      { title: "Haareya", cover: "", color: "cream", ytm: "https://music.youtube.com/watch?v=C14askJ1tO8" },
      { title: "Bad Girls Like You (English Version)", artist: "feat. DOLLA", cover: "", color: "ink", ytm: "https://music.youtube.com/watch?v=c1MZ0Yx-n-A" },
      { title: "Pyar Encore", cover: "", color: "lime", ytm: "https://music.youtube.com/watch?v=9iDLfVo8fpM" },
      { title: "Kamikaze", cover: "", color: "maroon", ytm: "https://music.youtube.com/watch?v=5h44JXkjUjA" }
    ]
  }
];

// All Time Collection (powers the "All time collection" card wheel on Home, separate from "Inside This Crate").
window.ALL_TIME_COLLECTION = [
  { title: "Bang Bang", cover: "", color: "lime", ytm: "https://music.youtube.com/watch?v=r_hiM42nGZM" },
  { title: "Nazar Lag Jayegi", cover: "", color: "maroon", ytm: "https://music.youtube.com/watch?v=GsDWDuW0wEg" },
  { title: "One Love", cover: "", color: "cream", ytm: "https://music.youtube.com/watch?v=1FdMm_O7it8" },
  { title: "Kangna (Acoustic Mix)", cover: "", color: "ink", ytm: "https://music.youtube.com/watch?v=ua_jvj9dZJQ" },
  { title: "Piche Tere", cover: "", color: "lime", ytm: "https://music.youtube.com/watch?v=sbvvWzE5-iI" },
  { title: "34 + 35", cover: "", color: "maroon", ytm: "https://music.youtube.com/watch?v=NplFevPlYDI" },
  { title: "Slow Motion", cover: "", color: "cream", ytm: "https://music.youtube.com/watch?v=VyzaQAf1s_M" },
  { title: "Kina Chir", cover: "", color: "ink", ytm: "https://music.youtube.com/watch?v=YE8S25WAII8" },
  { title: "Sheesha", cover: "", color: "lime", ytm: "https://music.youtube.com/watch?v=JPfoLgd3uKg" },
  { title: "I Wanna Be Yours", cover: "", color: "maroon", ytm: "https://music.youtube.com/watch?v=nyuo9-OjNNg" },
  { title: "Gall", cover: "", color: "cream", ytm: "https://music.youtube.com/watch?v=FVNSACXFAy0" },
  { title: "Kaafizyada", cover: "", color: "ink", ytm: "https://music.youtube.com/watch?v=w6Vj7fq1LEQ" },
  { title: "Bolo Bolo", cover: "", color: "lime", ytm: "https://music.youtube.com/watch?v=TSLfG53JUpc" },
  { title: "Brown Rang", cover: "", color: "maroon", ytm: "https://music.youtube.com/watch?v=O3-6zB3kg8M" },
  { title: "Boom Shaka", cover: "", color: "cream", ytm: "https://music.youtube.com/watch?v=0zmIgxfZz0M" },
  { title: "Dhundhala", cover: "", color: "ink", ytm: "https://music.youtube.com/watch?v=AnAs45V8CEg" },
  { title: "Bin Tere", cover: "", color: "lime", ytm: "https://music.youtube.com/watch?v=5IX-nUxDtJI" },
  { title: "Kabhi Kabhi Aditi", cover: "", color: "maroon", ytm: "https://music.youtube.com/watch?v=r9eGi0rVxBw" },
  { title: "Ek Main aur Ekk Tu", cover: "", color: "cream", ytm: "https://music.youtube.com/watch?v=jYGMn09YXOs" },
  { title: "Mitwa", cover: "", color: "ink", ytm: "https://music.youtube.com/watch?v=AsieVqOTRs0" },
  { title: "Ankhein Khuli", cover: "", color: "lime", ytm: "https://music.youtube.com/watch?v=iTok4C0S7vk" },
  { title: "Masakali 2.0", cover: "", color: "maroon", ytm: "https://music.youtube.com/watch?v=nFJkOALk5zY" },
  { title: "Mere Rashke Qamar", cover: "", color: "cream", ytm: "https://music.youtube.com/watch?v=iyxByIhwrC0" },
  { title: "Sawaal", cover: "", color: "ink", ytm: "https://music.youtube.com/watch?v=lG3RpIqP3CU" },
  { title: "Stay", cover: "", color: "lime", ytm: "https://music.youtube.com/watch?v=rkYlZnIbe2E" },
  { title: "Heat Waves", cover: "", color: "maroon", ytm: "https://music.youtube.com/watch?v=XDjB9E3YtUE" }
];

// Footer links. Add your own, then they show up in the footer icons and the SOCIALS column.
//   icon = ytmusic | youtube | instagram | x | mail
window.SITE = {
  socials: [
    { name: "YouTube Music", icon: "ytmusic", url: "https://music.youtube.com" },
    { name: "X (@sneha_does)", icon: "x", url: "https://x.com/sneha_does" },
    { name: "Email", icon: "mail", url: "mailto:snehamaity.official@gmail.com" }
  ]
};
