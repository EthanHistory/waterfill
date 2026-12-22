/** 세 조각이 맞물리며 나타나는 글자. 글자가 바뀔 때마다 다시 움직인다. */
export function PopText({ children }: { children: string }) {
  return (
    <span key={children} className="poptext">
      <span className="sr">{children}</span>
      {[0, 1, 2].map((i) => <span key={i} aria-hidden="true" className={`slice s${i}`}>{children}</span>)}
    </span>
  );
}
