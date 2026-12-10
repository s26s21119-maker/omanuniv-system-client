// Date helpers: conversion between the datetime-local input, ISO strings and the display format
const pad = n => String(n).padStart(2, "0");

// "2026-12-20T10:00:00.000Z" -> "2026-12-20T14:00" (browser local time) for a datetime-local input
export function toLocalInput(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// "2026-12-20T14:00" -> ISO
// "2026-12-20T14:00" -> ISO string (UTC) to send to the server
export function fromLocalInput(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

// Readable date and time, e.g. 20 Dec 2026, 14:00
export function formatDateTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

// Readable date only, e.g. 20 Dec 2026
export function formatDate(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

// Default value for a datetime-local input: a number of minutes from now
export function defaultLocalInput(minutesFromNow) {
  return toLocalInput(new Date(Date.now() + minutesFromNow * 60000).toISOString());
}
