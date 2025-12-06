const fs = require('fs');
const path = require('path');

const csvPath = path.join(__dirname, '../public/assets/appostamenti.csv');
const outputPath = path.join(__dirname, '../src/app/data/appostamenti.data.ts');

const csvContent = fs.readFileSync(csvPath, 'utf-8');
const lines = csvContent.split('\n');

// Skip header
const dataLines = lines.slice(1).filter(line => line.trim());

const markers = dataLines.map(line => {
  const parts = line.split(',');
  return {
    tabella_rt: parts[2],
    tipologia: parts[3],
    lat: parseFloat(parts[6]),
    lon: parseFloat(parts[5])
  };
});

const tsContent = `// Auto-generated from appostamenti.csv
// Total markers: ${markers.length}

export interface AppostamentoMarker {
  tabella_rt: string;
  tipologia: string;
  lat: number;
  lon: number;
}

export const APPOSTAMENTI_DATA: AppostamentoMarker[] = ${JSON.stringify(markers, null, 2)};
`;

fs.writeFileSync(outputPath, tsContent);
console.log(`✓ Generated ${outputPath} with ${markers.length} markers`);
