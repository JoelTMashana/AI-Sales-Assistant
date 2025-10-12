import fs from "fs";

const convertFinalOutputToCSV = ( inputFile, outputFile) => {
  if (!fs.existsSync(inputFile)) {
    console.error(`Input file not found: ${inputFile}`);
    process.exit(1);
  }

  const data = JSON.parse(fs.readFileSync(inputFile, "utf-8"));
  if (!Array.isArray(data) || data.length === 0) {
    console.error("JSON must be a non-empty array");
    process.exit(1);
  }

  const headers = Object.keys(data[0]);
  const csvRows = [headers.join(",")];


  for (const item of data) {
    const row = headers.map((key) => {
      const val = item[key] ?? "";
      return `"${String(val).replace(/"/g, '""')}"`;
    });
    csvRows.push(row.join(","));
  }

  fs.writeFileSync(outputFile, csvRows.join("\n"), "utf-8");
  console.log(`Converted ${data.length} records to ${outputFile}`);
};

convertFinalOutputToCSV("final_output.json", "final_output.csv");