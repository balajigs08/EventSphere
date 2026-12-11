import type { EventItem } from "./model";
const styles: Record<string, [string, string, string]> = {
  music: ["wave", "SOUND", "SYSTEM"],
  concert: ["wave", "SOUND", "SYSTEM"],
  design: ["grid", "FORM", "STUDIES"],
  conference: ["grid", "FORM", "STUDIES"],
  sports: ["track", "PACE", "CLUB"],
  theatre: ["stage", "ACT", "ONE"],
  art: ["stage", "OPEN", "STUDIO"],
};
export function Poster({ event }: { event: EventItem }) {
  const [style, a, b] = styles[event.category.toLowerCase()] ?? [
    "grid",
    "LIVE",
    "SERIES",
  ];
  return (
    <div className={"poster " + style} aria-hidden="true">
      <div className="texture" />
      <div className="poster-top">
        <span>ES / LIVE SERIES</span>
        <span>{event.category.toUpperCase()}</span>
      </div>
      <div className="poster-type">
        {a}
        <br />
        {b}
      </div>
      <div className="motif" />
      <div className="poster-code">{event.code}</div>
    </div>
  );
}
export function Brand() {
  return (
    <span className="brand">
      <i aria-hidden="true">◉</i> EventSphere
    </span>
  );
}
export function Hero() {
  return (
    <header className="hero">
      <div>
        <span className="eyebrow">
          <i /> THE EVENT GUIDE
        </span>
        <h1>
          Find your next
          <br />
          <em>you-had-to-be-there.</em>
        </h1>
        <p>Music, ideas, and live experiences. Your seat starts here.</p>
      </div>
      <div className="ticket-art" aria-hidden="true">
        <div className="ticket rear" />
        <div className="ticket front">
          <small>EVENTSPHERE　 /　 ADMIT ONE</small>
          <strong>
            LIVE
            <br />
            ENTRY
          </strong>
          <span className="barcode" />
        </div>
      </div>
    </header>
  );
}
