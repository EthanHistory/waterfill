/** 도장과 컵 그림. 화면에서는 <use href="#stamp-…">로 쓰고, 3D 도장은 여기서 바닥 무늬를 가져간다. */
export function StampSprite() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <defs><clipPath id="round"><circle cx="50" cy="50" r="48"/></clipPath></defs>
      <symbol id="stamp-black" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="48" fill="#1c1e2a"/>
        <g clipPath="url(#round)"><path d="M15 41C28 34 42 27 65 11C58 22 57 30 61 37L82 27C76 37 76 45 82 55L61 45C57 52 58 59 65 69C42 55 28 48 15 41Z" fill="#fff"/>
        <path d="M33 28C37 37 37 45 33 54M48 18C52 33 52 49 48 64" fill="none" stroke="#1c1e2a" strokeWidth="5"/>
        <circle cx="26" cy="39" r="2.4" fill="#1c1e2a"/>
        <path d="M-4 76C8 68 20 68 32 75S56 82 68 75S92 68 104 76V104H-4Z" fill="#1c1e2a"/>
        <path d="M-4 76C8 68 20 68 32 75S56 82 68 75S92 68 104 76" fill="none" stroke="#fff" strokeWidth="5"/></g>
      </symbol>
      <symbol id="stamp-orange" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="48" fill="#e8620a"/>
        <g clipPath="url(#round)"><path d="M36 26C44 14 58 15 64 29ZM40 56C46 66 56 65 60 54Z" fill="#fff"/>
        <ellipse cx="45" cy="41" rx="29" ry="18" fill="#fff"/>
        <path d="M68 41C76 36 82 30 87 24C82 36 82 46 87 58C82 52 76 46 68 41Z" fill="#fff"/>
        <path d="M35 23C40 35 40 47 35 59M56 23C61 35 61 47 56 59" fill="none" stroke="#e8620a" strokeWidth="6"/>
        <circle cx="25" cy="38" r="2.8" fill="#e8620a"/>
        <path d="M-4 76C8 68 20 68 32 75S56 82 68 75S92 68 104 76V104H-4Z" fill="#e8620a"/>
        <path d="M-4 76C8 68 20 68 32 75S56 82 68 75S92 68 104 76" fill="none" stroke="#fff" strokeWidth="5"/></g>
      </symbol>
      <symbol id="stamp-turtle" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="48" fill="#74733a"/>
        <g clipPath="url(#round)"><path d="M44 31C36 24 36 14 46 8C54 14 56 22 55 31ZM44 53C36 60 36 68 46 74C54 68 56 62 55 53ZM69 33C74 26 80 24 86 25C84 32 80 37 74 40ZM69 51C74 58 80 60 86 59C84 52 80 47 74 44Z" fill="#fff"/>
        <ellipse cx="21" cy="42" rx="9" ry="7" fill="#fff"/>
        <ellipse cx="53" cy="42" rx="25" ry="18" fill="#fff"/>
        <path d="M44 35L53 30L62 35V49L53 54L44 49ZM44 35L34 31M44 49L34 53M62 35L71 31M62 49L71 53M53 30V24M53 54V60" fill="none" stroke="#74733a" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M-4 76C8 68 20 68 32 75S56 82 68 75S92 68 104 76V104H-4Z" fill="#74733a"/>
        <path d="M-4 76C8 68 20 68 32 75S56 82 68 75S92 68 104 76" fill="none" stroke="#fff" strokeWidth="5"/></g>
      </symbol>
      <symbol id="stamp-whale" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="48" fill="#1238d6"/>
        <g clipPath="url(#round)"><path d="M50 34C43 24 31 20 16 22C18 34 27 39 35 43C43 47 45 55 43 64C41 71 36 75 30 79H70C64 75 59 71 57 64C55 55 57 47 65 43C73 39 82 34 84 22C69 20 57 24 50 34Z" fill="#fff"/>
        <path d="M-4 76C8 68 20 68 32 75S56 82 68 75S92 68 104 76V104H-4Z" fill="#1238d6"/>
        <path d="M-4 76C8 68 20 68 32 75S56 82 68 75S92 68 104 76" fill="none" stroke="#fff" strokeWidth="5"/></g>
      </symbol>
      <symbol id="cup-on" viewBox="0 0 64 64">
        <rect x="8" y="8" width="48" height="48" rx="9" fill="#fff"/>
        <path d="M8 24C18 18 24 18 32 24S48 30 56 24V56H8Z" fill="#1238d6"/>
        <rect x="8" y="8" width="48" height="48" rx="9" fill="none" stroke="#1238d6" strokeWidth="7"/>
      </symbol>
      <symbol id="cup-off" viewBox="0 0 64 64">
        <rect x="8" y="8" width="48" height="48" rx="9" fill="#fff" stroke="#a9b9ea" strokeWidth="7"/>
      </symbol>
    </svg>
  );
}
