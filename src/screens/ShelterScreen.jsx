import { TopBar } from "../components/Common.jsx";

// How to build a shelter. Placeholder until the guide content is ready;
// the earlier Log-Round Ring steps are still in src/data/shelters.js.
export function ShelterGuide() {
  return (
    <div className="placeholder" role="note">
      <p className="placeholder__title">Shelter guide coming soon</p>
    </div>
  );
}

export default function ShelterScreen({ back }) {
  return (
    <div className="screen">
      <TopBar title="How to Build a Shelter" onBack={back} />
      <div className="scroll pad" style={{ paddingTop: 4, paddingBottom: 28 }}>
        <ShelterGuide />
      </div>
    </div>
  );
}
