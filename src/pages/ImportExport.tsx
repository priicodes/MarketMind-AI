import React, { useState } from "react";

const API =
  (import.meta as any).env?.VITE_API_URL ||
  "http://127.0.0.1:8000";

type TradeRecord = {
  country: string;
  commodity: string;
  flow: string;
  value: number;
};

type Analysis = {
  total_imports: number;
  total_exports: number;
  trade_balance: number;
  total_records: number;
  countries: any[];
  commodities: any[];
  data_status: string;
};

const panel: React.CSSProperties = {
  background: "#111b2a",
  border: "1px solid #26354a",
  borderRadius: 14,
  padding: 18,
  color: "#f2f5fb"
};

export default function ImportExport() {

  const [records, setRecords] = useState<TradeRecord[]>([]);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [country, setCountry] = useState("India");
  const [commodity, setCommodity] = useState("Crude Oil");
  const [flow, setFlow] = useState("import");
  const [value, setValue] = useState("");

  const addRecord = () => {

    if (!country.trim() || !commodity.trim() || !value) {
      setError("Please fill in all trade details.");
      return;
    }

    const amount = Number(value);

    if (!Number.isFinite(amount) || amount < 0) {
      setError("Enter a valid non-negative trade value.");
      return;
    }

    setRecords(previous => [
      ...previous,
      {
        country: country.trim(),
        commodity: commodity.trim(),
        flow,
        value: amount
      }
    ]);

    setValue("");
    setError("");
  };

  const loadCSV = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {

    const file = event.target.files?.[0];

    if (!file) return;

    try {

      const text = await file.text();

      const lines = text.trim().split(/\r?\n/);

      const headers = lines[0]
        .split(",")
        .map(x => x.trim().toLowerCase());

      const required = [
        "country",
        "commodity",
        "flow",
        "value"
      ];

      if (!required.every(x => headers.includes(x))) {
        throw new Error(
          "CSV must contain country, commodity, flow and value columns."
        );
      }

      const parsed: TradeRecord[] = lines
        .slice(1)
        .filter(line => line.trim())
        .map(line => {

          const cells = line.split(",");

          const row: any = {};

          headers.forEach((header, index) => {
            row[header] = cells[index]?.trim();
          });

          return {
            country: row.country,
            commodity: row.commodity,
            flow: row.flow.toLowerCase(),
            value: Number(row.value)
          };
        });

      if (parsed.some(
        row =>
          !row.country ||
          !row.commodity ||
          !["import", "export"].includes(row.flow) ||
          !Number.isFinite(row.value) ||
          row.value < 0
      )) {
        throw new Error("CSV contains invalid trade records.");
      }

      setRecords(previous => [...previous, ...parsed]);
      setError("");

    } catch (e) {

      setError(
        e instanceof Error ? e.message : "Unable to read CSV."
      );

    } finally {
      event.target.value = "";
    }
  };

  const analyze = async () => {

    if (!records.length) {
      setError("Add or upload trade records first.");
      return;
    }

    setLoading(true);
    setError("");

    try {

      const response = await fetch(
        `${API}/api/trade/analyze`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ records })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Analysis failed.");
      }

      setAnalysis(result);

    } catch (e) {

      setError(
        e instanceof Error ? e.message : "Unable to analyze trade data."
      );

    } finally {
      setLoading(false);
    }
  };

  const format = (amount: number) =>
    amount.toLocaleString("en-IN", {
      maximumFractionDigits: 2
    });

  return (

    <main style={{ display: "grid", gap: 18, color: "#f2f5fb" }}>

      <header>
        <h2>Import / Export Intelligence</h2>

        <p style={{ color: "#91a0b5" }}>
          Analyse international trade flows, country balances
          and commodity-level trade activity.
        </p>
      </header>

      <section style={panel}>

        <h3>Add Trade Record</h3>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))",
          gap: 12
        }}>

          <input
            value={country}
            onChange={e => setCountry(e.target.value)}
            placeholder="Country"
          />

          <input
            value={commodity}
            onChange={e => setCommodity(e.target.value)}
            placeholder="Commodity"
          />

          <select
            value={flow}
            onChange={e => setFlow(e.target.value)}
          >
            <option value="import">Import</option>
            <option value="export">Export</option>
          </select>

          <input
            type="number"
            min="0"
            value={value}
            onChange={e => setValue(e.target.value)}
            placeholder="Trade value"
          />

        </div>

        <div style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          marginTop: 15
        }}>

          <button onClick={addRecord}>
            Add Record
          </button>

          <label style={{ cursor: "pointer" }}>
            Upload CSV
            <input
              type="file"
              accept=".csv"
              onChange={loadCSV}
              style={{ display: "none" }}
            />
          </label>

          <button
            onClick={analyze}
            disabled={loading}
            style={{
              background: "#20c997",
              color: "#07131a",
              border: 0,
              padding: 10,
              borderRadius: 8,
              fontWeight: 700
            }}
          >
            {loading ? "Analyzing..." : "Analyze Trade Data"}
          </button>

        </div>

        <p style={{ color: "#91a0b5", fontSize: 12 }}>
          CSV format: country,commodity,flow,value
        </p>

      </section>

      {error && (
        <div style={{ ...panel, color: "#ff9999" }}>
          {error}
        </div>
      )}

      <section style={panel}>

        <h3>Trade Records ({records.length})</h3>

        {records.map((record, index) => (

          <div key={index} style={{
            padding: 9,
            borderBottom: "1px solid #26354a"
          }}>
            {record.country} · {record.commodity} ·
            {record.flow.toUpperCase()} · {format(record.value)}
          </div>

        ))}

        {records.length === 0 && (
          <p style={{ color: "#91a0b5" }}>
            No trade records added yet.
          </p>
        )}

      </section>

      {analysis && (

        <>

          <section style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",
            gap: 12
          }}>

            <div style={panel}>
              <p>Total Imports</p>
              <h2>{format(analysis.total_imports)}</h2>
            </div>

            <div style={panel}>
              <p>Total Exports</p>
              <h2>{format(analysis.total_exports)}</h2>
            </div>

            <div style={panel}>
              <p>Trade Balance</p>
              <h2>{format(analysis.trade_balance)}</h2>
            </div>

            <div style={panel}>
              <p>Total Records</p>
              <h2>{analysis.total_records}</h2>
            </div>

          </section>

          <section style={panel}>

            <h3>Country-wise Trade Analysis</h3>

            <table style={{ width: "100%", textAlign: "left" }}>
              <thead>
                <tr>
                  <th>Country</th>
                  <th>Imports</th>
                  <th>Exports</th>
                  <th>Balance</th>
                </tr>
              </thead>

              <tbody>
                {analysis.countries.map((item: any) => (
                  <tr key={item.country}>
                    <td>{item.country}</td>
                    <td>{format(item.imports)}</td>
                    <td>{format(item.exports)}</td>
                    <td>{format(item.trade_balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

          </section>

          <section style={panel}>

            <h3>Commodity-wise Trade Analysis</h3>

            {analysis.commodities.map((item: any) => (
              <div
                key={item.commodity}
                style={{
                  padding: 10,
                  borderBottom: "1px solid #26354a"
                }}
              >
                <strong>{item.commodity}</strong>

                <div style={{ color: "#91a0b5" }}>
                  Imports: {format(item.imports)} ·
                  Exports: {format(item.exports)} ·
                  Total: {format(item.total_trade)}
                </div>
              </div>
            ))}

          </section>

          <p style={{ color: "#91a0b5", fontSize: 11 }}>
            Data status: {analysis.data_status}. Results are
            calculated from the records you supplied, not from
            a live international trade database.
          </p>

        </>

      )}

    </main>
  );
}