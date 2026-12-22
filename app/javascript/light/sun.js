// Where the sun is over Austin, and which room lights the wall tonight.
// Pure functions, no DOM. A plain script that sets window.Sun, so a page without the importmap can load it too.
// Equations: NOAA, https://gml.noaa.gov/grad/solcalc/calcdetails.html
(function (root) {
  "use strict";

  var LAT = 30.267, LON = -97.743, ZONE = "America/Chicago", ROOMS = 7;
  var RAD = Math.PI / 180, MINUTE = 60000, DAY = 86400000;
  var HORIZON = 90.833; // the sun's radius plus refraction: sunrise is when the upper edge shows

  var formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: ZONE, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", second: "numeric"
  });

  // Austin's own calendar and clock for any moment. `minute` counts from Austin midnight.
  function clock(date) {
    var p = {};
    formatter.formatToParts(date).forEach(function (part) { p[part.type] = Number(part.value); });
    return { year: p.year, month: p.month, day: p.day, minute: (p.hour % 24) * 60 + p.minute + p.second / 60 };
  }

  // The moment when Austin's clock shows `minute`, on the Austin day that contains `date`.
  function at(minute, date) {
    var guess = new Date(date.getTime() + (minute - clock(date).minute) * MINUTE);
    var off = minute - clock(guess).minute; // an hour out on the two days a year when the clocks change
    return Math.abs(off) < 61 ? new Date(guess.getTime() + off * MINUTE) : guess;
  }

  // Declination in radians, equation of time in minutes.
  function solar(ms) {
    var T = (ms / DAY + 2440587.5 - 2451545) / 36525;
    var L = (280.46646 + T * (36000.76983 + T * 0.0003032)) * RAD;
    var M = (357.52911 + T * (35999.05029 - 0.0001537 * T)) * RAD;
    var e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    var C = Math.sin(M) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
            Math.sin(2 * M) * (0.019993 - 0.000101 * T) + Math.sin(3 * M) * 0.000289;
    var node = (125.04 - 1934.136 * T) * RAD;
    var lambda = L + (C - 0.00569 - 0.00478 * Math.sin(node)) * RAD;
    var tilt = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
    var eps = (tilt + 0.00256 * Math.cos(node)) * RAD;
    var y = Math.pow(Math.tan(eps / 2), 2);
    var eot = 4 / RAD * (y * Math.sin(2 * L) - 2 * e * Math.sin(M) + 4 * e * y * Math.sin(M) * Math.cos(2 * L) -
              0.5 * y * y * Math.sin(4 * L) - 1.25 * e * e * Math.sin(2 * M));
    return { dec: Math.asin(Math.sin(eps) * Math.sin(lambda)), eot: eot };
  }

  // Unit vector towards the sun: E east, U up, S south. `elevation` in degrees.
  function sunAt(date) {
    var ms = date.getTime(), s = solar(ms), lat = LAT * RAD;
    var H = (((ms % DAY) / MINUTE + s.eot + 4 * LON) / 4 - 180) * RAD;
    var U = Math.sin(lat) * Math.sin(s.dec) + Math.cos(lat) * Math.cos(s.dec) * Math.cos(H);
    return {
      E: -Math.cos(s.dec) * Math.sin(H),
      U: U,
      S: Math.cos(s.dec) * Math.cos(H) * Math.sin(lat) - Math.sin(s.dec) * Math.cos(lat),
      elevation: Math.asin(U) / RAD
    };
  }

  // Sunrise, sunset and solar noon, as moments, for the Austin day that contains `date`.
  function sunTimes(date) {
    var c = clock(date), start = Date.UTC(c.year, c.month - 1, c.day), lat = LAT * RAD;
    function solve(side) {
      var ms = start + DAY / 2;
      for (var i = 0; i < 3; i++) { // the sun drifts a little between noon and sunset, so ask again at the answer
        var s = solar(ms);
        var H = side === 0 ? 0 : Math.acos(Math.cos(HORIZON * RAD) / (Math.cos(lat) * Math.cos(s.dec)) - Math.tan(lat) * Math.tan(s.dec)) / RAD;
        ms = start + (720 - 4 * (LON - side * H) - s.eot) * MINUTE;
      }
      return new Date(ms);
    }
    return { rise: solve(-1), noon: solve(0), set: solve(1) };
  }

  // One room a night, shifted by one each week so a weekday never keeps the same room.
  // Before noon it is still last night's room.
  function roomFor(date) {
    var c = clock(date);
    var n = Math.round((Date.UTC(c.year, c.month - 1, c.day) - Date.UTC(2026, 0, 1)) / DAY) - (c.minute < 720 ? 1 : 0);
    var k = (n + Math.floor(n / ROOMS)) % ROOMS;
    return (k + ROOMS) % ROOMS;
  }

  function label(minute) {
    var m = Math.floor(((minute % 1440) + 1440) % 1440);
    return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  }

  root.Sun = { clock: clock, at: at, sunAt: sunAt, sunTimes: sunTimes, roomFor: roomFor, label: label };
})(window);
