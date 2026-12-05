/* =====  EVENT DATE AND LOCATION: change only the words inside the quotes  ===== */
window.eventSettings = {
  date: "01/23/2027",            // month/day/year
  time: "2:00 PM",               // Ethiopia time (UTC+3), international clock
  venue: "Skylight Hotel",
  address: "Bole, Addis Ababa, Ethiopia",

  /* Paste the location between the quotes. The guest sees the map, not the link. Any of these work:
       1. the LONG address from the browser bar on Google Maps (it contains @ or !3d)
       2. coordinates, like "LATITUDE, LONGITUDE"
       3. Google Maps > Share > Embed a map > Copy HTML  (paste it between `backticks` instead of quotes)
     Short links (maps.app.goo.gl/...) hide the position: open one in a browser first, then copy the long address.
     If left empty, the map searches for the venue and address above. */
  mapLink: ""
};
