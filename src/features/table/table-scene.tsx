import { useId } from "react";

// Each active bay lights a small group of books as the shelf count changes.
const bays = [
  [53, 40], [155, 40], [32, 40], [176, 40], [11, 40], [197, 40],
  [32, 21], [176, 21], [11, 21], [197, 21], [32, 2], [176, 2],
  [11, 2], [197, 2], [53, 21],
];

export function TableScene({ shelves }: { shelves: number }) {
  const id = useId();
  const shelf = id + "shelf";
  const aura = id + "aura";
  return (
    <svg aria-hidden="true" viewBox="0 0 229 72" width="458" height="144" shapeRendering="crispEdges">
      <defs>
        <radialGradient id={aura}>
          <stop stopColor="#ecd2ff" stopOpacity=".85" />
          <stop offset=".39" stopColor="#a960ff" stopOpacity=".54" />
          <stop offset="1" stopColor="#6538c5" stopOpacity="0" />
        </radialGradient>
        <g id={shelf}>
          <path fill="#432940" d="M0 0h21v19H0z" />
          <path fill="#130f26" d="M1 2h19v14H1z" />
          <path fill="#a46254" d="M0 0h21v1H0zM1 16h20v1H1z" />
          <path fill="#713f42" d="M0 17h21v1H0z" />
          <path fill="currentColor" d="M2 5h3v11H2zM12 7h3v9h-3z" />
          <path fill="#485982" d="M5 4h4v12H5z" />
          <path fill="#783c5c" d="M9 6h3v10H9z" />
          <path fill="#987553" d="M16 4h3v12h-3z" />
          <path fill="#ffbf74" d="M2 7h3v1H2zM5 6h4v1H5zM9 13h3v1H9zM16 6h3v1h-3z" />
          <path fill="#251939" opacity=".52" d="M4 5h1v11H4zM8 4h1v12H8zM14 7h1v9h-1zM18 4h1v12h-1z" />
        </g>
      </defs>
      <path fill="#100e24" d="M0 0h229v72H0z" />
      <path fill="#22183a" d="M0 0h55v16h21v44H0zM229 0h-55v16h-21v44h76z" />
      <path fill="#493256" d="M6 0h4v60H6zM54 0h3v17h19v3H54zM219 0h4v60h-4zM155 18h20V0h-3v16h-17z" />
      <path fill="#271e3b" d="M0 59h229v13H0z" />
      <path fill="#181326" d="M0 62h229v2H0zM0 69h229v1H0zM13 64h3v5h-3zM56 64h3v5h-3zM167 64h3v5h-3zM207 64h3v5h-3z" />
      {bays.map(([x, y], index) => (
        <use
          key={index} href={"#" + shelf} x={x} y={y}
          color={["#ae6289", "#38918c", "#7e55b7"][index % 3]}
          opacity={index < shelves ? 1 : 0.15}
        />
      ))}
      <ellipse fill={"url(#" + aura + ")"} cx="114" cy="35" rx="76" ry="51" />
      <path fill="#100e24" d="M89 63h51v4H89zM84 49h61v7h-4v6H88v-6h-4z" />
      <path fill="#7842a4" d="M92 58h45v5H92zM86 51h57v4H86z" />
      <path fill="#a852bb" d="M89 46h51v5H89zM86 48h57v3H86z" />
      <path fill="#f69fb6" d="M86 48h57v2H86z" />
      <path fill="#57e7dc" d="M86 49h8v5h-8zM135 49h8v5h-8zM110 52h9v6h-9zM112 58h5v2h-5z" />
      <path fill="#bbfff7" d="M86 49h8v2h-8zM135 49h8v2h-8zM111 52h7v2h-7z" />
      <path fill="#452057" d="M88 19h12v3h8v2h13v-2h8v-3h12v18h-10v2h-9v3h-15v-3h-9v-2H88z" />
      <path fill="#ca4978" d="M88 18h5v15h8v2h8v3h11v-3h8v-2h8V18h5v17h-11v2h-8v3h-15v-3h-8v-2H88z" />
      <path fill="#e8ab73" d="M91 17h10v2h9v2h9v-2h9v-2h10v16h-10v2h-8v2h-11v-2h-8v-2H91z" />
      <path fill="#fff5b6" d="M92 14h11v2h6v2h4v16h-4v-2h-8v-2h-9zM116 18h4v-2h6v-2h11v16h-9v2h-8v2h-4z" />
      <path fill="#fffef5" d="M92 14h11v2h-9v10h-2zM126 14h11v2h-11zM120 16h6v2h-6z" />
      <path fill="#b98b67" d="M96 19h8v1h-8zM104 20h5v1h-5zM96 22h11v1H96zM96 25h7v1h-7zM120 27h6v1h-6zM126 25h7v1h-7zM120 30h3v1h-3z" />
      <path fill="#9b4e82" d="M126 17h2v2h2v2h-2v2h-2v-2h-2v-2h2zM113 18h3v18h-3zM105 34h3v9l-2-2h-1z" />
      <path fill="#ffeaaa" d="M80 18h2v2h2v2h-2v2h-2v-2h-2v-2h2zM147 31h2v2h2v2h-2v2h-2v-2h-2v-2h2zM121 3h2v2h-2zM68 11h2v2h-2zM153 8h2v2h-2zM91 40h2v2h-2z" />
      <path fill="#c8afff" d="M93 7h2v2h-2zM145 12h2v2h-2zM105 9h2v2h-2zM84 33h2v2h-2zM163 16h2v2h-2zM135 42h2v2h-2zM79 45h2v2h-2z" />
    </svg>
  );
}

export function Lapis() {
  return (
    <svg width="15" height="15" viewBox="0 0 12 12" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#2b4aba" d="M4 0h5v2h2v6H9v2H7v2H2v-2H0V5h2V2h2z" />
      <path fill="#568cff" d="M4 0h5v2H7v4H5v3H1V5h1V2h2z" />
      <path fill="#afe8ff" d="M4 1h3v2H4zM2 3h2v3H2z" />
      <path fill="#6eb5ff" d="M8 6h2v2H8zM6 8h2v2H6z" />
    </svg>
  );
}
