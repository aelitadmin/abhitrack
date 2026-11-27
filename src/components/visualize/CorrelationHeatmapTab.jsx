import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  ButtonGroup,
  Paper,
  Typography,
} from "@mui/material";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import * as d3 from "d3";

const CELL_SIZE = 42;
const LABEL_WIDTH = 150;
const TOP_SPACE = 140;
const BOTTOM_SPACE = 48;
const VIRIDIS_COLORS = ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"];
const correlationScale = d3
  .scaleLinear()
  .domain([-1, -0.5, 0, 0.5, 1])
  .range(VIRIDIS_COLORS)
  .clamp(true);

const toNumber = (value) => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== "string" || !value.trim()) return null;

  const parsed = Number(value.replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
};

const getCorrelation = (firstValues, secondValues) => {
  let count = 0;
  let meanFirst = 0;
  let meanSecond = 0;
  let firstVariance = 0;
  let secondVariance = 0;
  let covariance = 0;

  for (let index = 0; index < firstValues.length; index += 1) {
    const first = firstValues[index];
    const second = secondValues[index];
    if (first === null || second === null) continue;

    count += 1;
    const firstDelta = first - meanFirst;
    const secondDelta = second - meanSecond;
    meanFirst += firstDelta / count;
    meanSecond += secondDelta / count;

    firstVariance += firstDelta * (first - meanFirst);
    secondVariance += secondDelta * (second - meanSecond);
    covariance += firstDelta * (second - meanSecond);
  }

  if (count < 2) return null;

  if (firstVariance <= 0 || secondVariance <= 0) return null;

  const denominator = Math.sqrt(firstVariance * secondVariance);
  return Math.max(-1, Math.min(1, covariance / denominator));
};

const correlationColor = (value) => {
  if (value === null) return "#E2E8F0";
  return correlationScale(value);
};

const correlationTextColor = (value) => {
  if (value === null) return "#1E293B";

  const { r, g, b } = d3.color(correlationColor(value)).rgb();
  const linearize = (channel) => {
    const normalized = channel / 255;
    return normalized <= 0.04045
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4;
  };
  const luminance =
    0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);

  return luminance > 0.3 ? "#0F172A" : "#FFFFFF";
};

const CorrelationHeatmapTab = ({ datasets = [] }) => {
  const availableDatasets = useMemo(
    () =>
      datasets.filter(
        (dataset) => Array.isArray(dataset?.data) && dataset.data.length > 0,
      ),
    [datasets],
  );
  const [selectedDatasetIndex, setSelectedDatasetIndex] = useState(0);
  const [downloadError, setDownloadError] = useState("");
  const heatmapCanvasRef = useRef(null);
  const selectedDataset =
    availableDatasets[selectedDatasetIndex] || availableDatasets[0];

  const numericColumns = useMemo(() => {
    const rows = selectedDataset?.data || [];
    if (!rows.length) return [];

    return Object.keys(rows[0] || {})
      .map((name) => {
        const values = rows.map((row) => toNumber(row?.[name]));
        const valueCount = values.reduce(
          (count, value) => count + (value === null ? 0 : 1),
          0,
        );
        return { name, values, valueCount };
      })
      .filter((column) => column.valueCount >= 2);
  }, [selectedDataset]);

  const columns = useMemo(
    () => numericColumns.map((column) => column.name),
    [numericColumns],
  );

  const matrix = useMemo(() => {
    const result = Array.from({ length: numericColumns.length }, () =>
      Array(numericColumns.length).fill(null),
    );

    for (let rowIndex = 0; rowIndex < numericColumns.length; rowIndex += 1) {
      for (
        let columnIndex = rowIndex + 1;
        columnIndex < numericColumns.length;
        columnIndex += 1
      ) {
        const correlation = getCorrelation(
          numericColumns[rowIndex].values,
          numericColumns[columnIndex].values,
        );
        result[rowIndex][columnIndex] = correlation;
        result[columnIndex][rowIndex] = correlation;
      }
    }

    return result;
  }, [numericColumns]);

  const width = LABEL_WIDTH + columns.length * CELL_SIZE + 16;
  const height = TOP_SPACE + columns.length * CELL_SIZE + BOTTOM_SPACE;

  useEffect(() => {
    const canvas = heatmapCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || columns.length < 2) return;

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.ceil(width * pixelRatio);
    canvas.height = Math.ceil(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.fillStyle = "#FFFFFF";
    context.fillRect(0, 0, width, height);

    context.font = "11px Arial, sans-serif";
    context.fillStyle = "#334155";
    context.textBaseline = "alphabetic";
    columns.forEach((column, index) => {
      const x = LABEL_WIDTH + index * CELL_SIZE + CELL_SIZE / 2;
      const y = TOP_SPACE - 8;
      context.save();
      context.translate(x, y);
      context.rotate((-55 * Math.PI) / 180);
      context.textAlign = "left";
      context.fillText(
        column.length > 24 ? `${column.slice(0, 21)}...` : column,
        0,
        0,
      );
      context.restore();
    });

    context.font = "11px Arial, sans-serif";
    context.textAlign = "right";
    context.textBaseline = "middle";
    columns.forEach((column, rowIndex) => {
      const y = TOP_SPACE + rowIndex * CELL_SIZE + CELL_SIZE / 2;
      context.fillStyle = "#334155";
      context.font = "11px Arial, sans-serif";
      context.fillText(
        column.length > 22 ? `${column.slice(0, 19)}...` : column,
        LABEL_WIDTH - 8,
        y,
      );

      columns.forEach((_, columnIndex) => {
        if (rowIndex === columnIndex) return;

        const value = matrix[rowIndex][columnIndex];
        const x = LABEL_WIDTH + columnIndex * CELL_SIZE;
        const cellY = TOP_SPACE + rowIndex * CELL_SIZE;
        context.fillStyle = correlationColor(value);
        context.fillRect(x, cellY, CELL_SIZE - 2, CELL_SIZE - 2);
        context.fillStyle = correlationTextColor(value);
        context.font = "600 10px Arial, sans-serif";
        context.textAlign = "center";
        context.fillText(
          value === null ? "—" : value.toFixed(2),
          x + (CELL_SIZE - 2) / 2,
          cellY + (CELL_SIZE - 2) / 2,
        );
        context.textAlign = "right";
      });
    });

    context.font = "10px Arial, sans-serif";
    context.textBaseline = "alphabetic";
    context.fillStyle = "#64748B";
    context.textAlign = "left";
    context.fillText("−1 negative", LABEL_WIDTH, height - 10);
    const gradient = context.createLinearGradient(
      LABEL_WIDTH + 68,
      0,
      LABEL_WIDTH + 218,
      0,
    );
    VIRIDIS_COLORS.forEach((color, index) => {
      gradient.addColorStop(index / (VIRIDIS_COLORS.length - 1), color);
    });
    context.fillStyle = gradient;
    context.fillRect(LABEL_WIDTH + 68, height - 22, 150, 12);
    context.fillStyle = "#64748B";
    context.fillText("+1 positive", LABEL_WIDTH + 226, height - 10);
  }, [columns, height, matrix, width]);

  const updateHeatmapTooltip = (event) => {
    const canvas = event.currentTarget;
    const bounds = canvas.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) * width) / bounds.width;
    const y = ((event.clientY - bounds.top) * height) / bounds.height;
    const columnIndex = Math.floor((x - LABEL_WIDTH) / CELL_SIZE);
    const rowIndex = Math.floor((y - TOP_SPACE) / CELL_SIZE);

    if (
      x >= LABEL_WIDTH &&
      y >= TOP_SPACE &&
      rowIndex >= 0 &&
      rowIndex < columns.length &&
      columnIndex >= 0 &&
      columnIndex < columns.length
    ) {
      if (rowIndex === columnIndex) {
        canvas.title = "";
        return;
      }

      const value = matrix[rowIndex][columnIndex];
      canvas.title = `${columns[rowIndex]} × ${columns[columnIndex]}: ${
        value === null ? "not available" : value.toFixed(3)
      }`;
      return;
    }

    if (y < TOP_SPACE && columnIndex >= 0 && columnIndex < columns.length) {
      canvas.title = columns[columnIndex];
      return;
    }

    if (x < LABEL_WIDTH && rowIndex >= 0 && rowIndex < columns.length) {
      canvas.title = columns[rowIndex];
      return;
    }

    canvas.title = "";
  };

  const downloadPng = () => {
    setDownloadError("");
    const canvas = heatmapCanvasRef.current;
    if (!canvas) return;

    try {
      const link = document.createElement("a");
      link.download = `${selectedDataset?.sheetName || "Correlation"}_heatmap.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (error) {
      console.error("Could not export the correlation heatmap:", error);
      setDownloadError("Could not export the heatmap image.");
    }
  };

  if (!availableDatasets.length) {
    return (
      <Alert severity="info">
        No prepared dataset is available to create a correlation heatmap.
      </Alert>
    );
  }

  if (columns.length < 2) {
    return (
      <Alert severity="info">
        At least two numeric columns with data are needed to create a
        correlation heatmap.
      </Alert>
    );
  }

  return (
    <Box>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 1.5, sm: 2 },
          mb: 2,
          border: "1px solid #E2E8F0",
          borderRadius: 2,
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: { xs: "stretch", sm: "center" },
            flexDirection: { xs: "column", sm: "row" },
            gap: 1.5,
          }}
        >
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 750 }}>
              Correlation Heatmap
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Pearson correlations across numeric columns. The Viridis scale
              runs from purple for −1 to yellow for +1, with teal near zero.
              Same-variable comparisons are omitted.
            </Typography>
          </Box>
          <Button
            variant="outlined"
            size="small"
            startIcon={<DownloadRoundedIcon />}
            onClick={downloadPng}
          >
            Download PNG
          </Button>
        </Box>
        {downloadError && (
          <Alert severity="error" sx={{ mt: 1.5 }}>
            {downloadError}
          </Alert>
        )}
      </Paper>

      {availableDatasets.length > 1 && (
        <ButtonGroup size="small" sx={{ mb: 2, flexWrap: "wrap" }}>
          {availableDatasets.map((dataset, index) => (
            <Button
              key={`${dataset.sheetName || dataset.name}-${index}`}
              variant={
                selectedDatasetIndex === index ? "contained" : "outlined"
              }
              onClick={() => setSelectedDatasetIndex(index)}
            >
              {dataset.sheetName || dataset.name || `Data ${index + 1}`}
            </Button>
          ))}
        </ButtonGroup>
      )}

      <Paper
        elevation={0}
        sx={{
          p: 1.5,
          border: "1px solid #E2E8F0",
          borderRadius: 2,
          overflow: "auto",
          maxWidth: "100%",
        }}
      >
        <canvas
          ref={heatmapCanvasRef}
          role="img"
          aria-label={`Correlation heatmap for ${selectedDataset.sheetName || selectedDataset.name}`}
          title="Correlation heatmap"
          onMouseMove={updateHeatmapTooltip}
          onMouseLeave={(event) => {
            event.currentTarget.title = "Correlation heatmap";
          }}
          style={{ display: "block", width: `${width}px`, height: `${height}px` }}
        />
      </Paper>
    </Box>
  );
};

export default CorrelationHeatmapTab;
