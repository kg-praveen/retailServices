/**
 * Test stand-in for Target's redsky product API.
 *
 * The product tests used to call redsky.target.com live, so they failed
 * whenever that public API was unreachable. This replaces https.get for
 * redsky URLs only and answers from a small fixed catalog; every other
 * https call goes through untouched.
 */
const https = require("https");
const { EventEmitter } = require("events");

const REDSKY_HOST = "redsky.target.com";

// tcin -> product title; an id missing here behaves like an unknown product
const CATALOG = {
  13860428: "The Big Lebowski (Blu-ray)",
  13860427: "Conan the Barbarian (dvd_video)",
  13860425: "Godzilla (Blu-ray)",
  13860423: "Test item without a price record",
};

const buildBody = (tcin) => {
  const title = CATALOG[tcin];
  const item = title ? { tcin: String(tcin), product_description: { title } } : {};
  return JSON.stringify({ product: { item } });
};

let originalGet = null;

function fakeGet(url, options, callback) {
  const target = typeof url === "string" ? new URL(url) : url;
  if (!target || target.hostname !== REDSKY_HOST) {
    return originalGet.apply(https, arguments);
  }
  const cb = typeof options === "function" ? options : callback;
  const tcin = target.pathname.split("/").pop();

  const req = new EventEmitter();
  const res = new EventEmitter();
  res.statusCode = 200;
  setImmediate(() => {
    cb(res);
    res.emit("data", buildBody(tcin));
    res.emit("end");
  });
  return req;
}

function install() {
  if (!originalGet) {
    originalGet = https.get;
    https.get = fakeGet;
  }
}

function uninstall() {
  if (originalGet) {
    https.get = originalGet;
    originalGet = null;
  }
}

module.exports = { install, uninstall, CATALOG };
