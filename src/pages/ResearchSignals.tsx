
import React from "react";

const ResearchSignals: React.FC = () => {
  const indicators = [
    {
      name: "Moving Average Analysis",
      description: "Compare short-term and long-term moving averages.",
      status: "Awaiting market data"
    },
    {
      name: "RSI Momentum",
      description: "Study relative strength and potential momentum changes.",
      status: "Awaiting market data"
    },
    {
      name: "MACD Analysis",
      description: "Examine MACD and signal-line relationships.",
      status: "Awaiting market data"
    },
    {
      name: "News Sentiment",
      description: "Use traditional NLP to classify financial news sentiment.",
      status: "Awaiting news data"
    }
  ];

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <section className="welcome-row">
        <div>
          <h2>AI Research Signals</h2>
          <p>
            Explore research indicators using traditional NLP and
            machine-learning methods.
          </p>
        </div>
        <div className="date-chip">RESEARCH ENGINE</div>
      </section>

      <section className="panel" style={{ padding: 24 }}>
        <h3>Research Methodology</h3>
        <p className="demo-note">
          This module is designed around classical technical indicators,
          statistical analysis and traditional NLP.
        </p>

        <div className="stats-grid" style={{ marginTop: 20 }}>
          <div className="market-card">
            <small>Technical indicators</small>
            <h2>3</h2>
          </div>
          <div className="market-card">
            <small>Research categories</small>
            <h2>4</h2>
          </div>
          <div className="market-card">
            <small>Transformer models</small>
            <h2>Not used</h2>
          </div>
        </div>
      </section>

      <section className="panel" style={{ padding: 24 }}>
        <h3>Research Components</h3>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
          marginTop: 20
        }}>
          {indicators.map(item => (
            <div
              className="market-card"
              key={item.name}
              style={{ padding: 20 }}
            >
              <h3>{item.name}</h3>
              <p className="demo-note">{item.description}</p>
              <small>{item.status}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="panel" style={{ padding: 24 }}>
        <h3>Signal Interpretation</h3>
        <p className="demo-note">
          Research signals should be generated from verified market prices
          and processed financial news. No live signal is being claimed
          until the relevant backend data is connected.
        </p>
      </section>
    </div>
  );
};

export default ResearchSignals;
