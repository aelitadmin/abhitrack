import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  ButtonGroup,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  Menu,
  MenuItem,
  Paper,
  Select,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import * as d3 from "d3";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { downloadCanvas } from "../../utils/exportCanvas";

const BootstrappingTab = lazy(() => import("./BootstrappingTab"));
const BayesianTab = lazy(() => import("./BayesianTab"));
const MultiVariateScatterPlotTab = lazy(
  () => import("./MultiVariateScatterPlotTab"),
);
const DistributionCurveTab = lazy(() => import("./DistributionCurveTab"));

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

const getDatasetCorrelation = (dataset, firstColumn, secondColumn) => {
  const rows = dataset?.data || [];
  return getCorrelation(
    rows.map((row) => toNumber(row?.[firstColumn])),
    rows.map((row) => toNumber(row?.[secondColumn])),
  );
};

const MINI_CELL_SIZE = 56;
const MINI_LABEL_WIDTH = 145;
const MINI_TOP_SPACE = 126;
const MINI_BOTTOM_SPACE = 24;

const MiniCorrelationHeatmap = ({
  datasetName,
  xColumns,
  yColumns,
  matrix,
  highlightedColumns,
}) => {
  const canvasRef = useRef(null);
  const width = MINI_LABEL_WIDTH + xColumns.length * MINI_CELL_SIZE + 12;
  const height =
    MINI_TOP_SPACE + yColumns.length * MINI_CELL_SIZE + MINI_BOTTOM_SPACE;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !xColumns.length || !yColumns.length) return;

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.ceil(width * pixelRatio);
    canvas.height = Math.ceil(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.fillStyle = "#FFFFFF";
    context.fillRect(0, 0, width, height);

    context.font = "13px Arial, sans-serif";
    context.fillStyle = "#334155";
    context.textBaseline = "alphabetic";
    xColumns.forEach((column, index) => {
      const x = MINI_LABEL_WIDTH + index * MINI_CELL_SIZE + MINI_CELL_SIZE / 2;
      context.save();
      context.translate(x, MINI_TOP_SPACE - 8);
      context.rotate((-55 * Math.PI) / 180);
      context.textAlign = "left";
      context.fillText(
        column.length > 22 ? `${column.slice(0, 19)}...` : column,
        0,
        0,
      );
      context.restore();
    });

    context.textBaseline = "middle";
    yColumns.forEach((column, rowIndex) => {
      const y = MINI_TOP_SPACE + rowIndex * MINI_CELL_SIZE + MINI_CELL_SIZE / 2;
      context.fillStyle = "#334155";
      context.font = "13px Arial, sans-serif";
      context.textAlign = "right";
      context.fillText(
        column.length > 19 ? `${column.slice(0, 16)}...` : column,
        MINI_LABEL_WIDTH - 8,
        y,
      );

      xColumns.forEach((xColumn, columnIndex) => {
        const value = matrix[rowIndex][columnIndex];
        const x = MINI_LABEL_WIDTH + columnIndex * MINI_CELL_SIZE;
        const cellY = MINI_TOP_SPACE + rowIndex * MINI_CELL_SIZE;
        context.fillStyle = correlationColor(value);
        context.fillRect(x, cellY, MINI_CELL_SIZE - 2, MINI_CELL_SIZE - 2);
        context.fillStyle = correlationTextColor(value);
        context.font = "600 14px Arial, sans-serif";
        context.textAlign = "center";
        context.fillText(
          value === null ? "—" : value.toFixed(2),
          x + (MINI_CELL_SIZE - 2) / 2,
          cellY + (MINI_CELL_SIZE - 2) / 2,
        );

        if (
          highlightedColumns.includes(xColumn) &&
          highlightedColumns.includes(column)
        ) {
          context.strokeStyle = "#F97316";
          context.lineWidth = 2;
          context.strokeRect(
            x + 1,
            cellY + 1,
            MINI_CELL_SIZE - 4,
            MINI_CELL_SIZE - 4,
          );
        }
      });
    });
  }, [height, highlightedColumns, matrix, width, xColumns, yColumns]);

  return (
    <canvas
      ref={canvasRef}
      data-ai-analysis-image="mini-heatmap"
      role="img"
      aria-label={`Correlation mini heatmap for ${datasetName}`}
      title={`Correlation mini heatmap for ${datasetName}`}
      style={{
        display: "block",
        width: `${width}px`,
        maxWidth: "100%",
        height: "auto",
      }}
    />
  );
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
  const [aiPromptOpen, setAiPromptOpen] = useState(false);
  const [aiModeActive, setAiModeActive] = useState(false);
  const [topVariableCount, setTopVariableCount] = useState(5);
  const [referenceXColumn, setReferenceXColumn] = useState("");
  const [positiveTopVariables, setPositiveTopVariables] = useState([]);
  const [negativeTopVariables, setNegativeTopVariables] = useState([]);
  const [exportMenuAnchor, setExportMenuAnchor] = useState(null);
  const [isExportingPage, setIsExportingPage] = useState(false);
  const [draftXColumn, setDraftXColumn] = useState("");
  const [draftTopCount, setDraftTopCount] = useState(5);
  const [activeSlide, setActiveSlide] = useState(0);
  const heatmapCanvasRef = useRef(null);
  const pageExportRef = useRef(null);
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

  useEffect(() => {
    if (!columns.includes(referenceXColumn)) {
      setReferenceXColumn(columns[0] || "");
    }
  }, [columns, referenceXColumn]);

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

  const rankedGroups = useMemo(() => {
    const rankedColumns = columns
      .filter((column) => column !== referenceXColumn)
      .map((column) => ({
        column,
        score: getDatasetCorrelation(selectedDataset, referenceXColumn, column),
      }))
      .filter(({ score }) => score !== null);
    const positiveVariables = [
      referenceXColumn,
      ...rankedColumns
        .filter(({ score }) => score > 0)
        .sort((first, second) => second.score - first.score)
        .slice(0, Math.max(topVariableCount - 1, 0))
        .map(({ column }) => column),
    ].filter(Boolean);
    const negativeVariables = [
      referenceXColumn,
      ...rankedColumns
        .filter(({ score }) => score < 0)
        .sort((first, second) => first.score - second.score)
        .slice(0, Math.max(topVariableCount - 1, 0))
        .map(({ column }) => column),
    ].filter(Boolean);

    return {
      positiveVariables,
      negativeVariables,
      allVariables: [...new Set([...positiveVariables, ...negativeVariables])],
    };
  }, [columns, referenceXColumn, selectedDataset, topVariableCount]);

  const miniHeatmaps = useMemo(
    () =>
      [
        {
          key: "positive",
          title: "Top positive correlations",
          variables: positiveTopVariables,
        },
        {
          key: "negative",
          title: "Top negative correlations",
          variables: negativeTopVariables,
        },
      ].map(({ key, title, variables }) => {
        const xColumns = variables;
        const yColumns = variables;
        const miniMatrix = yColumns.map((yColumn) =>
          xColumns.map((xColumn) => {
            if (yColumn === xColumn) return null;
            return getDatasetCorrelation(selectedDataset, yColumn, xColumn);
          }),
        );
        return {
          key,
          title,
          variables,
          xColumns,
          yColumns,
          matrix: miniMatrix,
        };
      }),
    [negativeTopVariables, positiveTopVariables, selectedDataset],
  );
  const analysisColumns = useMemo(
    () =>
      referenceXColumn
        ? [
            referenceXColumn,
            ...rankedGroups.allVariables.filter(
              (column) => column !== referenceXColumn,
            ),
          ]
        : [],
    [rankedGroups.allVariables, referenceXColumn],
  );

  // const startAiMode = () => {
  //   setPositiveTopVariables(rankedGroups.positiveVariables);
  //   setNegativeTopVariables(rankedGroups.negativeVariables);
  //   setAiModeActive(true);
  //   setAiPromptOpen(false);
  // };
  const openAiPrompt = () => {
    setDraftXColumn(referenceXColumn);
    setDraftTopCount(topVariableCount);
    setAiPromptOpen(true);
  };

  const startAiMode = () => {
    setReferenceXColumn(draftXColumn);
    setTopVariableCount(draftTopCount);
    setAiModeActive(true);
    setAiPromptOpen(false);
  };
  useEffect(() => {
    if (!aiModeActive) return;
    setPositiveTopVariables(rankedGroups.positiveVariables);
    setNegativeTopVariables(rankedGroups.negativeVariables);
  }, [aiModeActive, rankedGroups]);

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
        if (
          aiModeActive &&
          rankedGroups.allVariables.includes(columns[rowIndex]) &&
          rankedGroups.allVariables.includes(columns[columnIndex])
        ) {
          context.strokeStyle = "#F97316";
          context.lineWidth = 2;
          context.strokeRect(x + 1, cellY + 1, CELL_SIZE - 4, CELL_SIZE - 4);
        }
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
  }, [aiModeActive, columns, height, matrix, rankedGroups.allVariables, width]);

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

  const exportPage = async (format) => {
    setExportMenuAnchor(null);
    setDownloadError("");
    const exportTarget = pageExportRef.current;
    if (!exportTarget) {
      setDownloadError("The page is not ready to export.");
      return;
    }
    if (aiModeActive) {
      const analysisImages = Array.from(
        exportTarget.querySelectorAll("[data-ai-analysis-image]"),
      );
      const availableImageTypes = new Set(
        analysisImages.map((element) => element.dataset.aiAnalysisImage),
      );
      const requiredImageTypes = [
        "distribution-curve",
        "multivariate-scatter",
        "bootstrap-confidence-intervals",
        "bayesian-posterior",
      ];
      if (requiredImageTypes.some((type) => !availableImageTypes.has(type))) {
        setDownloadError(
          "AI analysis is still loading. Try exporting again shortly.",
        );
        return;
      }
      if (
        analysisImages.some(
          (element) => element.dataset.aiAnalysisLoading === "true",
        )
      ) {
        setDownloadError(
          "AI analysis is still running. Wait for it to finish.",
        );
        return;
      }
    }
    setIsExportingPage(true);
    try {
      // const heatmapContainer = exportTarget.querySelector(
      //   "[data-export-heatmap]",
      // );
      // const exportWidth = Math.max(
      //   exportTarget.scrollWidth,
      //   heatmapContainer?.scrollWidth || 0,
      // );
      const exportWidth = exportTarget.clientWidth;
      const canvas = await html2canvas(exportTarget, {
        backgroundColor: "#FFFFFF",
        scale: 1.5,
        useCORS: true,
        width: exportWidth,
        windowWidth: Math.max(window.innerWidth, exportWidth),
        ignoreElements: (element) =>
          element.hasAttribute("data-html2canvas-ignore"),
        onclone: (clonedDocument) => {
          const clonedPage = clonedDocument.querySelector("[data-page-export]");
          const clonedHeatmap = clonedDocument.querySelector(
            "[data-export-heatmap]",
          );
          if (clonedPage) {
            clonedPage.style.width = `${exportWidth}px`;
            clonedPage.style.maxWidth = "none";
          }
          if (clonedHeatmap) {
            clonedHeatmap.style.width = "100%";
            clonedHeatmap.style.maxWidth = "none";
            clonedHeatmap.style.overflow = "visible";

            const heatmapImage = clonedHeatmap.querySelector("canvas");
            if (heatmapImage) {
              heatmapImage.style.width = "100%";
              heatmapImage.style.height = "auto";
            }
          }
          const viewport = clonedDocument.querySelector(
            "[data-slide-viewport]",
          );
          const track = clonedDocument.querySelector("[data-slide-track]");
          if (viewport) viewport.style.overflow = "visible";
          if (track) {
            track.style.display = "block";
            track.style.transform = "none";
            track.style.transition = "none";

            Array.from(track.children).forEach((card) => {
              card.style.height = "auto";
              card.style.overflow = "visible";
            });
          }
        },
      });
      const datasetName = (
        selectedDataset?.sheetName ||
        selectedDataset?.name ||
        "Correlation"
      ).replace(/[^\w-]+/g, "_");
      const fileName = `${datasetName}_correlation_report.${format}`;
      if (format === "pdf") {
        // 14400 is the tallest page a PDF safely supports
        const scale = Math.min(842 / canvas.width, 14400 / canvas.height);
        const pageWidth = canvas.width * scale;
        const pageHeight = canvas.height * scale;
        const pdf = new jsPDF({
          orientation: pageWidth > pageHeight ? "l" : "p",
          unit: "pt",
          format: [pageWidth, pageHeight],
        });
        pdf.addImage(
          canvas.toDataURL("image/jpeg", 0.95),
          "JPEG",
          0,
          0,
          pageWidth,
          pageHeight,
        );
        pdf.save(fileName);
      } else {
        await downloadCanvas(canvas, fileName, format);
      }
      // await downloadCanvas(
      //   canvas,
      //   `${datasetName}_correlation_report.${format}`,
      //   format,
      // );
    } catch (error) {
      console.error(`Could not export the page as ${format}:`, error);
      setDownloadError(`Could not export the page as ${format.toUpperCase()}.`);
    } finally {
      setIsExportingPage(false);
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
    <Box ref={pageExportRef} data-page-export>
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
          <Box
            data-html2canvas-ignore="true"
            sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}
          >
            <Button
              variant="contained"
              size="small"
              startIcon={<AutoAwesomeRoundedIcon />}
              onClick={openAiPrompt}
            >
              AI Mode
            </Button>
            <Button
              variant="outlined"
              size="small"
              startIcon={<DownloadRoundedIcon />}
              onClick={(event) => setExportMenuAnchor(event.currentTarget)}
              disabled={isExportingPage}
            >
              {isExportingPage ? "Exporting..." : "Export page"}
            </Button>
            <Menu
              anchorEl={exportMenuAnchor}
              open={Boolean(exportMenuAnchor)}
              onClose={() => setExportMenuAnchor(null)}
            >
              <MenuItem onClick={() => exportPage("png")}>
                Download PNG
              </MenuItem>
              <MenuItem onClick={() => exportPage("pdf")}>
                Download PDF
              </MenuItem>
            </Menu>
          </Box>
        </Box>
        {downloadError && (
          <Alert
            severity="error"
            sx={{ mt: 1.5 }}
            data-html2canvas-ignore="true"
          >
            {downloadError}
          </Alert>
        )}
      </Paper>

      <Dialog
        open={aiPromptOpen}
        onClose={() => setAiPromptOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Build a mini heatmap with AI Mode</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Choose how many variables to show in each group and a reference X
            variable. Positive and negative groups are ranked by their signed
            Pearson correlation to X in the currently selected range.
          </Typography>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            How many variables per group?
          </Typography>
          <ToggleButtonGroup
            exclusive
            fullWidth
            size="small"
            value={draftTopCount}
            onChange={(_, value) => {
              if (value) setDraftTopCount(value);
            }}
            sx={{ mb: 2 }}
          >
            <ToggleButton value={5}>Top 5 each</ToggleButton>
            <ToggleButton value={10}>Top 10 each</ToggleButton>
          </ToggleButtonGroup>
          <FormControl fullWidth size="small">
            <InputLabel id="ai-reference-x-label">
              Reference X variable
            </InputLabel>
            <Select
              labelId="ai-reference-x-label"
              value={draftXColumn}
              label="Reference X variable"
              onChange={(event) => setDraftXColumn(event.target.value)}
            >
              {columns.map((column) => (
                <MenuItem key={column} value={column}>
                  {column}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setAiPromptOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={startAiMode}
            // disabled={!referenceXColumn}
            disabled={!draftXColumn}
          >
            Generate mini heatmap
          </Button>
        </DialogActions>
      </Dialog>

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

      {aiModeActive && (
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
              alignItems: { xs: "stretch", sm: "center" },
              justifyContent: "space-between",
              flexDirection: { xs: "column", sm: "row" },
              gap: 1,
              mb: 1.5,
            }}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                AI Mode mini heatmaps
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Top positive and negative variables ranked against{" "}
                {referenceXColumn} in{" "}
                {selectedDataset.sheetName || selectedDataset.name}. Switching
                ranges updates the variable rankings and values to match the
                full heatmap; orange outlines mark selected variables there.
              </Typography>
            </Box>
            <Box
              data-html2canvas-ignore="true"
              sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}
            >
              <ToggleButtonGroup
                exclusive
                size="small"
                value={topVariableCount}
                onChange={(_, value) => {
                  if (value) setTopVariableCount(value);
                }}
                aria-label="Number of top variables"
              >
                <ToggleButton value={5}>Top 5</ToggleButton>
                <ToggleButton value={10}>Top 10</ToggleButton>
              </ToggleButtonGroup>
              <Button
                size="small"
                variant="outlined"
                startIcon={<AutoAwesomeRoundedIcon />}
                // onClick={() => setAiPromptOpen(true)}
                onClick={openAiPrompt}
              >
                Change prompt
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => setAiModeActive(false)}
              >
                Exit AI Mode
              </Button>
            </Box>
          </Box>
          <Box
            sx={{
              width: { xs: "100%", sm: 460 },
              mx: "auto",
              mb: 2,
            }}
            aria-label="Correlation color scale"
          >
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", textAlign: "center", mb: 0.5 }}
            >
              Pearson correlation
            </Typography>
            <Box
              sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}
            >
              <Typography variant="caption">−1</Typography>
              <Typography variant="caption">0</Typography>
              <Typography variant="caption">+1</Typography>
            </Box>
            <Box
              sx={{
                height: 16,
                borderRadius: 1,
                background: `linear-gradient(90deg, ${VIRIDIS_COLORS.join(", ")})`,
              }}
            />
            <Box
              sx={{ display: "flex", justifyContent: "space-between", mt: 0.5 }}
            >
              <Typography variant="caption" color="text.secondary">
                Strong negative
              </Typography>
              <Typography variant="caption" color="text.secondary">
                No correlation
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Strong positive
              </Typography>
            </Box>
          </Box>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                md: `repeat(${Math.min(miniHeatmaps.length, 2)}, minmax(0, 1fr))`,
              },
              alignItems: "stretch",
              gap: 1.5,
              width: "100%",
            }}
          >
            {miniHeatmaps.map(
              ({
                key,
                title,
                variables,
                xColumns: miniXColumns,
                yColumns: miniYColumns,
                matrix: miniMatrix,
              }) => (
                <Paper
                  key={key}
                  variant="outlined"
                  sx={{
                    p: 2,
                    minWidth: 0,
                    width: "100%",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <Typography
                    variant="subtitle1"
                    sx={{ fontWeight: 700, mb: 1.5 }}
                  >
                    {title}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ mb: 1 }}
                  >
                    Correlations for{" "}
                    {selectedDataset.sheetName || selectedDataset.name}
                  </Typography>
                  {variables.length < 2 ? (
                    <Alert severity="info">
                      No {key} correlations were found for {referenceXColumn}.
                    </Alert>
                  ) : (
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        width: "100%",
                        flex: 1,
                        overflowX: "auto",
                      }}
                    >
                      <MiniCorrelationHeatmap
                        datasetName={title}
                        xColumns={miniXColumns}
                        yColumns={miniYColumns}
                        matrix={miniMatrix}
                        highlightedColumns={variables}
                      />
                    </Box>
                  )}
                </Paper>
              ),
            )}
          </Box>
          <Box sx={{ mt: 2 }}>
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
                    Focused analysis: {referenceXColumn}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Analysis includes this X variable and its top positive and
                    negative correlates from{" "}
                    {selectedDataset.sheetName || selectedDataset.name}.
                  </Typography>
                </Box>
              </Box>
            </Paper>
            {/* <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" },
                gap: 2,
                alignItems: "start",
              }}
            > */}

            <Box
              data-html2canvas-ignore="true"
              sx={{ display: "flex", justifyContent: "center", mb: 1.5 }}
            >
              <ButtonGroup size="small">
                <Button
                  aria-label="Previous"
                  onClick={() => setActiveSlide((i) => (i + 3) % 4)}
                >
                  ‹
                </Button>
                {[0, 1, 2, 3].map((i) => (
                  <Button
                    key={i}
                    variant={activeSlide === i ? "contained" : "outlined"}
                    onClick={() => setActiveSlide(i)}
                  >
                    {i + 1}
                  </Button>
                ))}
                <Button
                  aria-label="Next"
                  onClick={() => setActiveSlide((i) => (i + 1) % 4)}
                >
                  ›
                </Button>
              </ButtonGroup>
            </Box>
            <Box data-slide-viewport sx={{ overflow: "clip" }}>
              <Box
                data-slide-track
                sx={{
                  display: "flex",
                  alignItems: "flex-start",
                  transform: `translateX(-${activeSlide * 100}%)`,
                  transition: "transform 0.35s ease",
                }}
              >
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    minWidth: 0,
                    // gridColumn: "1 / -1",
                    flex: "0 0 100%",
                    boxSizing: "border-box",
                    height: activeSlide === 0 ? "auto" : 0,
                    overflow: "hidden",
                    border: "1px solid #E2E8F0",
                    borderRadius: 2,
                  }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                    Distribution curve
                  </Typography>
                  <Suspense
                    fallback={
                      <Typography>Loading distribution curve...</Typography>
                    }
                  >
                    <DistributionCurveTab
                      key={`${referenceXColumn}-${topVariableCount}-${selectedDatasetIndex}`}
                      chartOnly
                      referenceColumn={referenceXColumn}
                      availableColumns={analysisColumns}
                      initialSelectedColumns={analysisColumns}
                      datasets={availableDatasets}
                    />
                  </Suspense>
                </Paper>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    minWidth: 0,
                    // gridColumn: "1 / -1",
                    flex: "0 0 100%",
                    boxSizing: "border-box",
                    height: activeSlide === 1 ? "auto" : 0,
                    overflow: "hidden",
                    border: "1px solid #E2E8F0",
                    borderRadius: 2,
                  }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                    Multivariate scatter plot
                  </Typography>
                  <Suspense
                    fallback={
                      <Typography>
                        Loading multivariate scatter plot...
                      </Typography>
                    }
                  >
                    <MultiVariateScatterPlotTab
                      key={`${referenceXColumn}-${topVariableCount}-${selectedDatasetIndex}`}
                      chartOnly
                      referenceColumn={referenceXColumn}
                      availableColumns={analysisColumns}
                      datasets={availableDatasets}
                    />
                  </Suspense>
                </Paper>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    minWidth: 0,
                    // gridColumn: "1 / -1",
                    flex: "0 0 100%",
                    boxSizing: "border-box",
                    height: activeSlide === 2 ? "auto" : 0,
                    overflow: "hidden",
                    border: "1px solid #E2E8F0",
                    borderRadius: 2,
                  }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                    Bootstrap analysis
                  </Typography>
                  <Suspense
                    fallback={
                      <Typography>Loading bootstrap analysis...</Typography>
                    }
                  >
                    <BootstrappingTab
                      key={`${referenceXColumn}-${topVariableCount}-${selectedDatasetIndex}`}
                      chartOnly
                      referenceColumn={referenceXColumn}
                      availableColumns={analysisColumns}
                      datasets={availableDatasets}
                    />
                  </Suspense>
                </Paper>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    minWidth: 0,
                    // gridColumn: "1 / -1",
                    flex: "0 0 100%",
                    boxSizing: "border-box",
                    height: activeSlide === 3 ? "auto" : 0,
                    overflow: "hidden",
                    border: "1px solid #E2E8F0",
                    borderRadius: 2,
                  }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                    Bayesian analysis
                  </Typography>
                  <Suspense
                    fallback={
                      <Typography>Loading Bayesian analysis...</Typography>
                    }
                  >
                    <BayesianTab
                      key={`${referenceXColumn}-${topVariableCount}-${selectedDatasetIndex}`}
                      chartOnly
                      referenceColumn={referenceXColumn}
                      availableColumns={analysisColumns}
                      datasets={availableDatasets}
                    />
                  </Suspense>
                </Paper>
              </Box>
            </Box>
          </Box>
        </Paper>
      )}

      <Paper
        data-export-heatmap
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
          style={{
            display: "block",
            width: `${width}px`,
            height: `${height}px`,
          }}
        />
      </Paper>
    </Box>
  );
};

export default CorrelationHeatmapTab;
