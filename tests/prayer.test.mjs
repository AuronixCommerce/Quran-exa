import test from "node:test";
import assert from "node:assert/strict";
import { cities, defaultsFor, qibla, schedule } from "../lib/quranexa/prayer.ts";
const city = (name) => cities.find((c) => c.name[0] === name);
const clock = (date, zone) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit" }).format(date);
test("Qibla bearings agree with published values", () => {
  for (const [name, bearing] of [["London", 119], ["New York", 58.5], ["Karachi", 267.7], ["Jakarta", 295.1], ["Istanbul", 151.6]])
    assert.ok(Math.abs(qibla(city(name)) - bearing) < 1, `${name} ${qibla(city(name))}`);
});
test("times follow the calendar day of the chosen city and stay in order", () => {
  for (const place of cities)
    for (const iso of ["2027-01-02T20:30:00Z", "2027-06-21T02:00:00Z"]) {
      const now = new Date(iso);
      const { times, next } = schedule({ place, ...defaultsFor(place.zone) }, now);
      for (let i = 1; i < times.length; i++) assert.ok(times[i].time > times[i - 1].time, place.name[0] + times[i].id);
      assert.ok(next.time > now && next.time - now < 86400000, place.name[0]);
      const day = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: place.zone }).format(d);
      assert.equal(day(times[2].time), day(now), place.name[0]);
    }
});
test("the Hanafi setting moves only Asr", () => {
  const place = city("Karachi"),
    now = new Date("2027-01-02T04:00:00Z"),
    a = schedule({ place, method: "Karachi", hanafi: true }, now).times,
    b = schedule({ place, method: "Karachi", hanafi: false }, now).times;
  a.forEach((x, i) =>
    x.id === "asr" ? assert.ok(x.time > b[i].time) : assert.equal(+x.time, +b[i].time),
  );
  assert.match(clock(a[2].time, place.zone), /^12:3\d$/);
});
