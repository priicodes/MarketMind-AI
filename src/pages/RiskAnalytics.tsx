
import React, { useState } from "react";

const RiskAnalytics: React.FC = () => {
  const [investment, setInvestment] = useState("100000");
  const [volatility, setVolatility] = useState("20");
  const [riskFreeRate, setRiskFreeRate] = useState("6");

  const amount = Number(investment);
  const vol = Number(volatility);
  const rate = Number(riskFreeRate);

  const valid =
    Number.isFinite(amount) &&
    Number.isFinite(vol) &&
    Number.isFinite(rate) &&
    amount > 0 &&
    vol >= 0 &&
    rate >= 0;

  const dailyVolatility = valid ? vol / Math.sqrt(252) : 0;
  const estimatedDailyRisk = valid
    ? (amount * dailyVolatility) / 100
    : 0;

  const annualRiskAmount = valid
    ? (amount * vol) / 100
    : 0;

  const riskLevel =
    vol < 10 ? "Low" : vol < 20 ? "Moderate" : "High";

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <section className="welcome-row">
        <div>
          <h2>Portfolio Risk Analytics</h2>
          <p>Explore volatility and estimated portfolio risk.</p>
        </div>
        <div className="date-chip">RISK ANALYSIS</div>
      </section>

      <section className="panel" style={{ padding: 24 }}>
        <h3>Risk Calculation Inputs</h3>
        <p className="demo-note">
          Enter portfolio assumptions to calculate illustrative risk metrics.
        </p>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 16,
          marginTop: 20
        }}>
          <label>
            <span className="demo-note">Investment amount (₹)</span>
            <input
              type="number"
              min="1"
              value={investment}
              onChange={e => setInvestment(e.target.value)}
              style={fieldStyle}
            />
          </label>

          <label>
            <span className="demo-note">Annual volatility (%)</span>
            <input
              type="number"
              min="0"
              step="0.1"
              value={volatility}
              onChange={e => setVolatility(e.target.value)}
              style={fieldStyle}
            />
          </label>

          <label>
            <span className="demo-note">Risk-free rate (%)</span>
            <input
              type="number"
              min="0"
              step="0.1"
              value={riskFreeRate}
              onChange={e => setRiskFreeRate(e.target.value)}
              style={fieldStyle}
            />
          </label>
        </div>
      </section>

      {valid ? (
        <>
          <section className="stats-grid">
            <div className="market-card">
              <small>Annual volatility</small>
              <h2>{vol.toFixed(2)}%</h2>
            </div>
            <div className="market-card">
              <small>Estimated annual risk amount</small>
              <h2>₹{annualRiskAmount.toLocaleString("en-IN", {
                maximumFractionDigits: 2
              })}</h2>
            </div>
            <div className="market-card">
              <small>Estimated daily risk amount</small>
              <h2>₹{estimatedDailyRisk.toLocaleString("en-IN", {
                maximumFractionDigits: 2
              })}</h2>
            </div>
            <div className="market-card">
              <small>Volatility category</small>
              <h2>{riskLevel}</h2>
            </div>
          </section>

          <section className="panel" style={{ padding: 24 }}>
            <h3>Risk Interpretation</h3>
            <p className="demo-note">
              Based on the entered annual volatility, this portfolio has a
              {` ${riskLevel.toLowerCase()} `} volatility classification.
            </p>
            <p className="demo-note">
              Risk-free rate entered: {rate.toFixed(2)}%.
              It is an input for further risk-adjusted return analysis.
            </p>
          </section>
        </>
      ) : (
        <section className="panel" style={{ padding: 24 }}>
          <p role="alert">Enter a positive investment amount and valid non-negative percentages.</p>
        </section>
      )}

      <p className="demo-note">
        These are illustrative calculations, not predictions or investment advice.
        Actual portfolio risk requires historical returns and asset correlations.
      </p>
    </div>
  );
};

const fieldStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  marginTop: 8,
  padding: 12,
  borderRadius: 8,
  border: "1px solid #34445b",
  background: "#0b1422",
  color: "#f2f5fb"
};

export default RiskAnalytics;
