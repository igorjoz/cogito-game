const renamed = {
  "atlas-akademii-v1": "cogito-v1",
  "atlas-settings-1": "cogito-settings-1",
  "atlas-room": "cogito-room",
};
try {
  for (const [from, to] of Object.entries(renamed)) {
    const value = localStorage.getItem(from);
    if (value === null) continue;
    if (localStorage.getItem(to) === null) localStorage.setItem(to, value);
    localStorage.removeItem(from);
  }
} catch {}
