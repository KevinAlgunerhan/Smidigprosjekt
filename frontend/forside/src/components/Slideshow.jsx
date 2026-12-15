import { useEffect, useState } from "react";

export default function Slideshow({ images, time }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((c) => (c + 1) % images.length);
    }, time);
    return () => clearInterval(timer);
  }, [images.length, time]);

  return (
    <div className="slideshow">
      {images.map((src, i) => (
        <div
          key={src}
          className={i === current ? "slide active" : "slide"}
          style={{ backgroundImage: `url(${src})` }}
        />
      ))}
      <div className="slide-shade" />

      <div className="dots">
        {images.map((src, i) => (
          <button
            key={src}
            className={i === current ? "dot on" : "dot"}
            onClick={() => setCurrent(i)}
            aria-label={"Vis bilde " + (i + 1)}
          />
        ))}
      </div>
    </div>
  );
}
