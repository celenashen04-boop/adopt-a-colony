import { useStore } from "../lib/store.jsx";
import { pad3 } from "../lib/format.js";
import { speciesName, speciesScientific } from "../lib/nest.js";
import { IconChevron } from "../components/Icons.jsx";
import { MediaItem, SpeciesCover, latestMedia } from "../components/Overlays.jsx";

function Row({ nest, go }) {
  const cover = latestMedia(nest);
  return (
    <button type="button" className="list-row" onClick={() => go("colony", { id: nest.id })}>
      <div className="thumb thumb--56">{cover ? <MediaItem item={cover} controls={false} /> : <SpeciesCover scientific={speciesScientific(nest)} />}</div>
      <div className="list-row__body">
        <p className="list-row__title">
          {pad3(nest.num)} · {nest.name}
        </p>
        <p className="muted-12">{[speciesName(nest), nest.place].filter(Boolean).join(" · ")}</p>
        {nest.status === "invasive" && <p className="small-status">Invasive sighting</p>}
        {nest.status === "unadopted" && <p className="small-status">Logged · needs a guardian</p>}
      </div>
      <IconChevron width={18} height={18} />
    </button>
  );
}

// "My colonies" section, shown under the map.
export default function MyColonies({ go, showTitle = true }) {
  const { state } = useStore();
  const adopted = state.nests.filter((n) => n.guardian === "me" && n.status === "adopted");
  const logged = state.nests.filter((n) => n.loggedByMe && n.guardian !== "me");

  return (
    <section className={`pad stack-16 colonies ${showTitle ? "" : "colonies--bare"}`} aria-label="My Nests">
      <div className="stack-8">
        {showTitle && <h2 id="my-colonies" className="h2 h2--section">My Nests</h2>}
        {adopted.length ? (
          adopted.map((n) => <Row key={n.id} nest={n} go={go} />)
        ) : (
          <p className="muted-12">
            You haven’t adopted a nest yet. Tap a dashed pin that needs a guardian, or mark a new nest.
          </p>
        )}
      </div>
      {logged.length > 0 && (
        <div className="stack-8">
          <h3 className="h2">Logged by You</h3>
          {logged.map((n) => (
            <Row key={n.id} nest={n} go={go} />
          ))}
        </div>
      )}
    </section>
  );
}
