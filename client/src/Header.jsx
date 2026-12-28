import "./header.css";

const REPO = "https://github.com/odesagovori/wildfire-cause-predictor";

export default function Header() {
  return (
    <div className="landing">
      <nav className="site-nav">
        <a className="brand" href="#">
          <span aria-hidden="true" />
          Wildfire Lookout
        </a>
        <div>
          <a href="#desk-station">Predict</a>
          <a href={`${REPO}#method`}>How it works</a>
          <a href={REPO}>GitHub</a>
        </div>
      </nav>

      <div className="landing-copy">
        <h1>What started the fire?</h1>
        <p>
          Mark a spot, pick a date and hour, and see the likely causes,
          learned from 1.19 million US wildfires.
        </p>
        <a className="cta" href="#desk-station">Predict a cause</a>
      </div>
    </div>
  );
}