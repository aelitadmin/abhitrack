import {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
  createRef,
} from "react";
import DebouncedTextField from "../DebouncedTextField";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Alert,
  Autocomplete,
  Paper,
  ToggleButtonGroup,
  ToggleButton,
  IconButton,
  Tooltip as MuiTooltip,
  Button,
  ButtonGroup,
  Switch,
  FormControlLabel,
  Collapse,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Checkbox,
  Chip,
  Select,
  Menu,
  MenuItem,
  FormHelperText,
} from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import ZoomInIcon from "@mui/icons-material/ZoomIn";
import ZoomOutIcon from "@mui/icons-material/ZoomOut";
import CenterFocusStrongIcon from "@mui/icons-material/CenterFocusStrong";
import PanToolIcon from "@mui/icons-material/PanTool";
import RefreshIcon from "@mui/icons-material/Refresh";
import AnalyticsIcon from "@mui/icons-material/Analytics";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import InfoIcon from "@mui/icons-material/Info";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import BarChartIcon from "@mui/icons-material/BarChart";
import ScaleIcon from "@mui/icons-material/Scale";
import ScatterPlotIcon from "@mui/icons-material/ScatterPlot";
import TuneIcon from "@mui/icons-material/Tune";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import * as d3 from "d3";
import { v4 as uuidv4 } from "uuid";
import logo from "../../assets/abhitech-logo.png";
import html2canvas from "html2canvas";
import { downloadCanvas } from "../../utils/exportCanvas";
import ChartSettingsModal from "../ChartSettingsModal";
import SaveVisualizationButton from "../SaveVisualizationButton";
import Draggable from "react-draggable";

const BASE_COLORS = [
  "#1D4ED8",
  "#DC2626",
  "#059669",
  "#D97706",
  "#7C3AED",
  "#DB2777",
  "#0891B2",
  "#EA580C",
  "#4338CA",
  "#0D9488",
];

const UNIQUE_SERIES_COLORS = [
  "#1D4ED8",
  "#DC2626",
  "#059669",
  "#D97706",
  "#7C3AED",
  "#DB2777",
  "#0891B2",
  "#EA580C",
  "#1D4ED8",
  "#0D9488",
  "#65A30D",
  "#C026D3",
  "#0284C7",
  "#E11D48",
  "#16A34A",
  "#CA8A04",
  "#9333EA",
  "#E8590C",
  "#0369A1",
  "#BE123C",
  "#15803D",
  "#A16207",
  "#6D28D9",
  "#C2410C",
  "#0E7490",
  "#9F1239",
  "#166534",
  "#854D0E",
  "#5B21B6",
  "#B91C1C",
  "#047857",
  "#B45309",
  "#7E22CE",
  "#C0266D",
  "#0369A1",
  "#4D7C0F",
  "#A21CAF",
  "#1D4ED8",
  "#B91C1C",
  "#047857",
];

const lightenColor = (hex, amount = 0.45) => {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = (num >> 16) & 0xff;
  const g = (num >> 8) & 0xff;
  const b = num & 0xff;
  const lr = Math.round(r + (255 - r) * amount);
  const lg = Math.round(g + (255 - g) * amount);
  const lb = Math.round(b + (255 - b) * amount);
  return `#${((1 << 24) | (lr << 16) | (lg << 8) | lb).toString(16).slice(1)}`;
};

const darkenColor = (hex, amount = 0.3) => {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = (num >> 16) & 0xff;
  const g = (num >> 8) & 0xff;
  const b = num & 0xff;
  const dr = Math.round(r * (1 - amount));
  const dg = Math.round(g * (1 - amount));
  const db = Math.round(b * (1 - amount));
  return `#${((1 << 24) | (dr << 16) | (dg << 8) | db).toString(16).slice(1)}`;
};

const buildPairColorMap = (pairs, datasetNames) => {
  const map = {};
  pairs.forEach((pair, idx) => {
    const base = BASE_COLORS[idx % BASE_COLORS.length];
    const datasetColors = {};
    datasetNames.forEach((datasetName, dsIndex) => {
      if (dsIndex === 0) {
        datasetColors[datasetName] = base;
      } else {
        const variantTier = Math.floor((dsIndex - 1) / 2);
        const useLight = (dsIndex - 1) % 2 === 0;
        datasetColors[datasetName] = useLight
          ? lightenColor(base, Math.min(0.55, 0.25 + 0.12 * variantTier))
          : darkenColor(base, Math.min(0.55, 0.25 + 0.1 * variantTier));
      }
    });
    map[pair.key] = { base, datasetColors };
  });
  return map;
};

const sanitizeClassName = (value) => {
  return String(value)
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
};

const CustomSlider = ({
  value,
  onChange,
  min,
  max,
  step,
  label,
  formatValue,
}) => {
  const [tempValue, setTempValue] = useState(value);
  const [isDragging, setIsDragging] = useState(false);

  const handleMouseDown = () => setIsDragging(true);
  const handleMouseUp = () => {
    setIsDragging(false);
    onChange(tempValue);
  };

  const handleChange = (newValue) => {
    setTempValue(newValue);
  };

  useEffect(() => {
    if (!isDragging) {
      setTempValue(value);
    }
  }, [value, isDragging]);

  return (
    <Box
      sx={{
        width: "100%",
        p: 1.5,
        border: "1px solid #E8EDF5",
        borderRadius: 2,
        bgcolor: "#FAFBFD",
      }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 1,
        }}
      >
        <Typography variant="body2" sx={{ fontWeight: 700, color: "#334155" }}>
          {label}
        </Typography>
        <Typography
          variant="body2"
          sx={{
            fontWeight: 600,
            color: "#1D4ED8",
            backgroundColor: "#EFF6FF",
            padding: "2px 8px",
            borderRadius: "12px",
            fontSize: "0.8rem",
          }}
        >
          {formatValue ? formatValue(tempValue) : tempValue}
        </Typography>
      </Box>
      <Box
        sx={{
          position: "relative",
          height: "6px",
          backgroundColor: "#E2E8F0",
          borderRadius: "3px",
          cursor: "pointer",
        }}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
      >
        <Box
          sx={{
            position: "absolute",
            left: 0,
            top: 0,
            height: "100%",
            backgroundColor: "#1D4ED8",
            borderRadius: "3px",
            width: `${((tempValue - min) / (max - min)) * 100}%`,
            transition: isDragging ? "none" : "width 0.2s ease",
          }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={tempValue}
          onChange={(e) => handleChange(Number(e.target.value))}
          style={{
            position: "absolute",
            top: "-8px",
            left: 0,
            width: "100%",
            height: "22px",
            opacity: 0,
            cursor: "pointer",
          }}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
        />
      </Box>
    </Box>
  );
};

const EditableLabel = ({ value, onChange, color }) => {
  const [editing, setEditing] = useState(false);
  const [localValue, setLocalValue] = useState(value);
  const inputRef = useRef(null);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const handleConfirm = () => {
    const nextValue = localValue.trim();
    if (nextValue) {
      onChange(nextValue);
    }
    setEditing(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter") handleConfirm();
    if (event.key === "Escape") {
      setLocalValue(value);
      setEditing(false);
    }
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={localValue}
        onChange={(event) => setLocalValue(event.target.value)}
        onBlur={handleConfirm}
        onKeyDown={handleKeyDown}
        style={{
          border: `1.5px solid ${color}`,
          borderRadius: "6px",
          padding: "2px 8px",
          fontSize: "0.75rem",
          fontWeight: 700,
          color,
          background: "#fff",
          outline: "none",
          width: "120px",
          fontFamily: "inherit",
        }}
      />
    );
  }

  return (
    <span
      onClick={() => setEditing(true)}
      title="Click to rename"
      style={{
        fontWeight: 700,
        color,
        fontSize: "0.75rem",
        cursor: "text",
        borderBottom: `1px dashed ${color}`,
        paddingBottom: "1px",
      }}
    >
      {value}
    </span>
  );
};

const MultiVariateScatterPlotTab = ({
  withProductData = [],
  withoutProductData = [],
  availableColumns = [],
  clientName = "",
  plantName = "",
  productName = "",
  datasets = [],
  chartOnly = false,
  referenceColumn,
}) => {
  const [selectedXVars, setSelectedXVars] = useState(() =>
    chartOnly && referenceColumn ? [referenceColumn] : [],
  );
  const [selectedYVars, setSelectedYVars] = useState(() =>
    chartOnly
      ? availableColumns.filter((column) => column !== referenceColumn)
      : [],
  );
  const [activePairs, setActivePairs] = useState([]);
  const [datasetView, setDatasetView] = useState(() =>
    chartOnly ? "individual" : "combined",
  );
  const [showInsights, setShowInsights] = useState(false);
  const [showSummaryCards, setShowSummaryCards] = useState(false);
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const zoomRef = useRef(null);
  const zoomRectRef = useRef(null);
  const [tooltip, setTooltip] = useState({
    visible: false,
    x: 0,
    y: 0,
    data: null,
  });
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const pageRef = useRef(null);
  const [exportMenuAnchor, setExportMenuAnchor] = useState(null);
  const [isExportingPage, setIsExportingPage] = useState(false);
  const [exportPageError, setExportPageError] = useState("");

  const [showLines, setShowLines] = useState(false);
  const [showArea, setShowArea] = useState(false);
  const [areaOpacity, setAreaOpacity] = useState(0.15);
  const [lineWidth, setLineWidth] = useState(2);

  const [scaleMode, setScaleMode] = useState("global");
  const [currentPairKey, setCurrentPairKey] = useState(null);

  const [chartSettings, setChartSettings] = useState({
    pointSize: 6,
    opacity: 0.5,
    showGrid: true,
    showTrendLines: true,
    trendLineMode: "average",
    showOutliers: false,
    showCorrelation: false,
    withProductColorOverride: {},
    withoutProductColorOverride: {},
  });

  const [draftSettings, setDraftSettings] = useState(null);

  const [customXRange, setCustomXRange] = useState({
    min: "",
    max: "",
    auto: true,
  });
  const [customYRange, setCustomYRange] = useState({
    min: "",
    max: "",
    auto: true,
  });
  const [fixedXRange, setFixedXRange] = useState(null);
  const [datasetLabels, setDatasetLabels] = useState({});
  const [editingLegendDataset, setEditingLegendDataset] = useState(null);
  const [datasetColors, setDatasetColors] = useState({});

  const [pairColors, setPairColors] = useState({});

  const [pairDatasetColors, setPairDatasetColors] = useState({});

  const [perPairRanges, setPerPairRanges] = useState({});

  const canvasRef = useRef(null);
  const [currentTransform, setCurrentTransform] = useState(d3.zoomIdentity);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const [annotations, setAnnotations] = useState([]);
  const [annotationPositions, setAnnotationPositions] = useState({});
  const annotationRefs = useRef({});

  const addAnnotation = () => {
    const id = Date.now();
    setAnnotations((prev) => [
      ...prev,
      {
        id,
        text: "",
        field: "",
        pairKey: scaleMode === "perPair" ? currentPairKey : null,
      },
    ]);
    setAnnotationPositions((prev) => ({ ...prev, [id]: { x: 120, y: 120 } }));
  };

  const removeAnnotation = (id) => {
    setAnnotations((prev) => prev.filter((a) => a.id !== id));
    setAnnotationPositions((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const updateAnnotation = (id, key, value) => {
    setAnnotations((prev) =>
      prev.map((a) => (a.id === id ? { ...a, [key]: value } : a)),
    );
  };

  const handleAnnotationDragStop = (id, data) => {
    setAnnotationPositions((prev) => ({
      ...prev,
      [id]: { x: data.x, y: data.y },
    }));
  };

  const handleAnnotationDrag = (id, data) => {
    setAnnotationPositions((prev) => ({
      ...prev,
      [id]: { x: data.x, y: data.y },
    }));
  };

  const visibleAnnotations = useMemo(() => {
    if (scaleMode === "perPair" && currentPairKey) {
      return annotations.filter((a) => a.pairKey === currentPairKey);
    }
    return annotations;
  }, [annotations, scaleMode, currentPairKey]);

  const [filterColumn, setFilterColumn] = useState("");
  const [filterMin, setFilterMin] = useState("");
  const [filterMax, setFilterMax] = useState("");

  const isDateString = useCallback((value) => {
    if (!value || typeof value !== "string") return false;
    const dateRegex = /^\d{4}-\d{2}-\d{2}([\sT]\d{2}:\d{2}:\d{2}(\.\d{3})?)?$/;
    return dateRegex.test(value) && !isNaN(Date.parse(value));
  }, []);

  const toNumeric = useCallback((value) => {
    if (value === null || value === undefined) return null;
    if (typeof value === "number") return value;
    if (value instanceof Date && !isNaN(value.getTime()))
      return value.getTime();

    if (typeof value === "string") {
      const str = value.trim();
      if (!str) return null;

      const num = Number(str);
      if (!isNaN(num)) {
        if (Math.abs(num) > 1e11) return num;
        if (Number.isInteger(num) && num >= 25000 && num <= 50000) {
          const date = new Date((num - 25569) * 86400 * 1000);
          return isNaN(date.getTime()) ? null : date.getTime();
        }
        return num;
      }

      const dt = new Date(str);
      return isNaN(dt.getTime()) ? null : dt.getTime();
    }

    return null;
  }, []);

  const formatValue = useCallback((value, isDateTime) => {
    if (isDateTime && value && typeof value === "number") {
      const date = new Date(value);
      const dateStr = date.toISOString().split("T")[0];
      const timeStr = date.toTimeString().split(" ")[0];
      return timeStr === "00:00:00" ? dateStr : `${dateStr} ${timeStr}`;
    }
    if (typeof value === "number")
      return value.toLocaleString(undefined, { maximumFractionDigits: 4 });
    return String(value);
  }, []);

  const generateFileName = (visualizationName) => {
    const parts = [];
    if (clientName) parts.push(clientName.replace(/\s+/g, "_"));
    if (plantName) parts.push(plantName.replace(/\s+/g, "_"));
    if (productName) parts.push(productName.replace(/\s+/g, "_"));
    parts.push(visualizationName.replace(/\s+/g, "_"));
    return parts.join("-");
  };

  const availableColumnsForFilter = useMemo(
    () => availableColumns || [],
    [availableColumns],
  );

  const isDateTimeColumn = useCallback(
    (data, columnName) => {
      if (!data || data.length === 0 || !columnName) return false;
      const sampleValues = data
        .slice(0, 20)
        .map((row) => row?.[columnName])
        .filter((val) => val != null);
      if (sampleValues.length === 0) return false;
      let dateCount = 0;
      for (const val of sampleValues) {
        if (isDateString(String(val))) dateCount++;
      }
      return dateCount > sampleValues.length * 0.7;
    },
    [isDateString],
  );

  const parseDateTimeFromInput = useCallback((inputValue) => {
    if (!inputValue) return null;
    const date = new Date(inputValue);
    return isNaN(date.getTime()) ? null : date.getTime();
  }, []);

  const columnIsDateTime = useMemo(() => {
    const all = [...withProductData, ...withoutProductData];
    return isDateTimeColumn(all, filterColumn);
  }, [withProductData, withoutProductData, filterColumn, isDateTimeColumn]);

  const parseValue = useCallback((value, treatAsDateTime) => {
    if (treatAsDateTime) {
      const date = new Date(value);
      return isNaN(date.getTime()) ? null : date.getTime();
    }
    const num = Number(value);
    return isNaN(num) ? null : num;
  }, []);

  const applyFilterToData = useCallback(
    (data) => {
      if (!filterColumn || !Array.isArray(data)) return data || [];
      const minVal = columnIsDateTime
        ? filterMin
          ? parseDateTimeFromInput(filterMin)
          : null
        : filterMin !== ""
          ? Number.parseFloat(filterMin)
          : null;
      const maxVal = columnIsDateTime
        ? filterMax
          ? parseDateTimeFromInput(filterMax)
          : null
        : filterMax !== ""
          ? Number.parseFloat(filterMax)
          : null;
      if (minVal == null && maxVal == null) return data;
      return data.filter((row) => {
        const raw = row?.[filterColumn];
        if (raw == null) return false;
        const v = parseValue(raw, columnIsDateTime);
        if (v == null) return false;
        if (minVal != null && v < minVal) return false;
        if (maxVal != null && v > maxVal) return false;
        return true;
      });
    },
    [
      columnIsDateTime,
      filterColumn,
      filterMax,
      filterMin,
      parseDateTimeFromInput,
      parseValue,
    ],
  );

  const allDatasets = useMemo(() => {
    const sourceDatasets =
      Array.isArray(datasets) && datasets.length > 0
        ? datasets
        : [
            { name: "With Product", data: withProductData || [] },
            { name: "Without Product", data: withoutProductData || [] },
          ];

    return sourceDatasets
      .filter(
        (dataset) => Array.isArray(dataset?.data) && dataset.data.length > 0,
      )
      .map((dataset) => ({
        ...dataset,
        data: applyFilterToData(dataset.data),
      }));
  }, [applyFilterToData, datasets, withProductData, withoutProductData]);

  useEffect(() => {
    setDatasetColors((prev) => {
      const next = { ...prev };
      allDatasets.forEach((dataset, index) => {
        const key = dataset.name || `dataset${index}`;
        if (!next[key]) {
          const OFFSET = 6;
          next[key] = BASE_COLORS[(index + OFFSET) % BASE_COLORS.length];
        }
      });
      return next;
    });
  }, [allDatasets]);

  useEffect(() => {
    setDatasetLabels((prev) => {
      const next = { ...prev };
      allDatasets.forEach((dataset, index) => {
        const key = dataset.name || `dataset${index}`;
        if (!next[key]) {
          next[key] = dataset.name || `Dataset ${index + 1}`;
        }
      });
      return next;
    });
  }, [allDatasets]);

  const resetLocalFilter = useCallback(() => {
    setFilterColumn("");
    setFilterMin("");
    setFilterMax("");
  }, []);

  useEffect(() => {
    if (chartOnly) setDatasetView("individual");
  }, [chartOnly]);

  useEffect(() => {
    if (!Array.isArray(availableColumns) || availableColumns.length === 0)
      return;

    if (chartOnly) {
      const primaryColumn = availableColumns.includes(referenceColumn)
        ? referenceColumn
        : availableColumns[0];
      setSelectedXVars([primaryColumn]);
      setSelectedYVars(
        availableColumns.filter((column) => column !== primaryColumn),
      );
      return;
    }

    setSelectedXVars((prev) => {
      if (prev.length > 0) return prev;
      return [availableColumns[0]];
    });

    setSelectedYVars((prev) => {
      if (prev.length > 0) return prev;
      const fallback = availableColumns[1] || availableColumns[0];
      return [fallback];
    });
  }, [availableColumns, chartOnly, referenceColumn]);

  const allPairs = useMemo(() => {
    const pairs = [];
    selectedXVars.forEach((x) => {
      selectedYVars.forEach((y) => {
        if (x !== y) pairs.push({ x, y, key: `${x}__${y}` });
      });
    });
    return pairs;
  }, [selectedXVars, selectedYVars]);

  const [visibleDatasetNames, setVisibleDatasetNames] = useState(() =>
    allDatasets.map((dataset) => dataset.name),
  );

  useEffect(() => {
    setVisibleDatasetNames((prev) => {
      const names = allDatasets.map((d) => d.name);
      const preserved = prev.filter((n) => names.includes(n));
      names.forEach((n) => {
        if (!preserved.includes(n)) preserved.push(n);
      });
      return preserved;
    });
  }, [allDatasets]);

  const pairColorMap = useMemo(() => {
    const map = buildPairColorMap(allPairs, visibleDatasetNames);

    allPairs.forEach((pair) => {
      const override = pairColors[pair.key];
      if (!override || !map[pair.key]) return;

      const datasetVariants = {};
      visibleDatasetNames.forEach((datasetName, dsIndex) => {
        if (dsIndex === 0) {
          datasetVariants[datasetName] = override;
        } else {
          const variantTier = Math.floor((dsIndex - 1) / 2);
          const useLight = (dsIndex - 1) % 2 === 0;
          datasetVariants[datasetName] = useLight
            ? lightenColor(override, Math.min(0.55, 0.25 + 0.12 * variantTier))
            : darkenColor(override, Math.min(0.55, 0.25 + 0.1 * variantTier));
        }
      });

      map[pair.key] = { base: override, datasetColors: datasetVariants };
    });

    return map;
  }, [allPairs, visibleDatasetNames, pairColors]);

  const getPairDatasetColor = useCallback(
    (pairKey, dataset) => {
      if (allPairs.length === 1) {
        const datasetIndex = Math.max(
          0,
          allDatasets.findIndex((item) => item.name === dataset),
        );
        return (
          datasetColors[dataset] ||
          BASE_COLORS[(datasetIndex + 6) % BASE_COLORS.length]
        );
      }

      const comboKey = `${pairKey}|||${dataset}`;

      if (pairDatasetColors[comboKey]) return pairDatasetColors[comboKey];

      const pairIndex = Math.max(
        0,
        allPairs.findIndex((pair) => pair.key === pairKey),
      );
      const datasetIndex = Math.max(
        0,
        allDatasets.findIndex((ds) => ds.name === dataset),
      );
      const seriesIndex =
        pairIndex * Math.max(allDatasets.length, 1) + datasetIndex;

      return UNIQUE_SERIES_COLORS[seriesIndex % UNIQUE_SERIES_COLORS.length];
    },
    [pairDatasetColors, allPairs, allDatasets, datasetColors],
  );

  const getPairBaseColor = useCallback(
    (pairKey) => {
      if (pairColors[pairKey]) return pairColors[pairKey];
      const firstDataset = allDatasets[0]?.name;
      return firstDataset
        ? getPairDatasetColor(pairKey, firstDataset)
        : BASE_COLORS[0];
    },
    [pairColors, allDatasets, getPairDatasetColor],
  );

  const getDatasetColor = useCallback(
    (dataset) => {
      return (
        datasetColors[dataset] ||
        BASE_COLORS[
          visibleDatasetNames.indexOf(dataset) % BASE_COLORS.length
        ] ||
        BASE_COLORS[0]
      );
    },
    [datasetColors, visibleDatasetNames],
  );

  const getPointColor = useCallback(
    (pairKey, dataset) => {
      return getPairDatasetColor(pairKey, dataset);
    },
    [getPairDatasetColor],
  );

  const getTrendLineColor = useCallback(
    (pairKey, dataset) => {
      return getPairDatasetColor(pairKey, dataset);
    },
    [getPairDatasetColor],
  );

  const getSeriesVisualOffset = useCallback(
    (pairKey, dataset) => {
      const pairIndex = Math.max(
        0,
        allPairs.findIndex((pair) => pair.key === pairKey),
      );
      const datasetIndex = Math.max(
        0,
        allDatasets.findIndex((ds) => ds.name === dataset),
      );
      const datasetCount = Math.max(allDatasets.length, 1);
      const seriesIndex = pairIndex * datasetCount + datasetIndex;
      const totalSeries = Math.max(allPairs.length * datasetCount, 1);

      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      const angle = seriesIndex * goldenAngle;

      const radius = totalSeries <= 1 ? 0 : 4 + (seriesIndex % 3) * 2.5;

      return {
        dx: Math.cos(angle) * radius,
        dy: Math.sin(angle) * radius,
      };
    },
    [allPairs, allDatasets],
  );

  useEffect(() => {
    setActivePairs(allPairs.map((p) => p.key));
  }, [allPairs]);

  useEffect(() => {
    const newPerPairRanges = {};
    allPairs.forEach((pair) => {
      if (!perPairRanges[pair.key]) {
        newPerPairRanges[pair.key] = {
          xRange: { min: "", max: "", auto: true },
          yRange: { min: "", max: "", auto: true },
        };
      } else {
        newPerPairRanges[pair.key] = perPairRanges[pair.key];
      }
    });
    setPerPairRanges((prev) => ({ ...prev, ...newPerPairRanges }));
  }, [allPairs]);

  const processData = useCallback(
    (data, pairs, datasetLabel) => {
      const result = [];
      for (const pair of pairs) {
        for (let idx = 0; idx < data.length; idx++) {
          const row = data[idx];
          const xRaw = row[pair.x];
          const yRaw = row[pair.y];
          const xVal = toNumeric(xRaw);
          const yVal = toNumeric(yRaw);
          if (xVal != null && yVal != null && !isNaN(xVal) && !isNaN(yVal)) {
            result.push({
              x: xVal,
              y: yVal,
              xDisplay: xRaw,
              yDisplay: yRaw,
              xLabel: pair.x,
              yLabel: pair.y,
              pairKey: pair.key,
              dataset: datasetLabel,
              id: uuidv4(),
              original: row,
            });
          }
        }
      }
      return result.sort((a, b) => a.x - b.x);
    },
    [toNumeric],
  );

  const datasetPointsByName = useMemo(() => {
    const pointsByName = {};
    allDatasets.forEach((dataset) => {
      pointsByName[dataset.name] = processData(
        dataset.data || [],
        allPairs,
        dataset.name,
      );
    });
    return pointsByName;
  }, [allDatasets, allPairs, processData]);

  const allPoints = useMemo(() => {
    const visiblePoints = [];
    allDatasets.forEach((dataset) => {
      if (!visibleDatasetNames.includes(dataset.name)) return;
      visiblePoints.push(...(datasetPointsByName[dataset.name] || []));
    });
    return visiblePoints.filter((pt) => activePairs.includes(pt.pairKey));
  }, [allDatasets, visibleDatasetNames, datasetPointsByName, activePairs]);

  useEffect(() => {
    try {
      const datasetSummaries = allDatasets.map((ds) => ({
        name: ds.name,
        rows: (ds.data || []).length,
      }));
      const pointsCounts = Object.fromEntries(
        Object.entries(datasetPointsByName || {}).map(([k, pts]) => [
          k,
          pts.length,
        ]),
      );
      console.debug("ScatterTab Debug:", {
        datasetSummaries,
        availableColumns: (availableColumns || []).slice(0, 20),
        selectedXVars,
        selectedYVars,
        allPairs,
        pointsCounts,
        allPointsCount: (allPoints || []).length,
      });
    } catch (err) {
      console.error("ScatterTab debug logging failed", err);
    }
  }, [
    allDatasets,
    availableColumns,
    selectedXVars,
    selectedYVars,
    allPairs,
    datasetPointsByName,
    allPoints,
  ]);

  const currentPairPoints = useMemo(() => {
    if (!currentPairKey || scaleMode !== "perPair") return allPoints;
    return allPoints.filter((pt) => pt.pairKey === currentPairKey);
  }, [allPoints, currentPairKey, scaleMode]);

  const calculateTrendLine = useCallback((points, pairKey) => {
    if (!points || points.length < 2) return null;
    const pairPoints = points.filter((p) => p.pairKey === pairKey);
    if (pairPoints.length < 2) return null;
    let sumX = 0,
      sumY = 0,
      sumXY = 0,
      sumXX = 0;
    const n = pairPoints.length;
    pairPoints.forEach((point) => {
      sumX += point.x;
      sumY += point.y;
      sumXY += point.x * point.y;
      sumXX += point.x * point.x;
    });
    const denominator = n * sumXX - sumX * sumX;
    if (denominator === 0) return null;
    const slope = (n * sumXY - sumX * sumY) / denominator;
    const intercept = (sumY - slope * sumX) / n;
    if (isNaN(slope) || isNaN(intercept)) return null;
    const minX = Math.min(...pairPoints.map((p) => p.x));
    const maxX = Math.max(...pairPoints.map((p) => p.x));
    return [
      { x: minX, y: minX * slope + intercept },
      { x: maxX, y: maxX * slope + intercept },
    ];
  }, []);

  const calculateCurveFitTrendLine = useCallback((points) => {
    if (!points || points.length < 3) return null;
    const sorted = [...points].sort((a, b) => a.x - b.x);
    const windowSize = Math.max(5, Math.round(sorted.length * 0.3));
    return sorted.map((pt, idx) => {
      const start = Math.max(0, idx - Math.floor(windowSize / 2));
      const end = Math.min(sorted.length, idx + Math.ceil(windowSize / 2));
      const windowPoints = sorted.slice(start, end);
      const avgY =
        windowPoints.reduce((sum, p) => sum + p.y, 0) / windowPoints.length;
      return { x: pt.x, y: avgY };
    });
  }, []);

  const globalAutoRanges = useMemo(() => {
    const activePoints = allPoints.filter((pt) =>
      activePairs.includes(pt.pairKey),
    );

    if (activePoints.length === 0)
      return { xMin: 0, xMax: 1, yMin: 0, yMax: 1 };

    const allXValues = activePoints.map((d) => d.x);
    const allYValues = activePoints.map((d) => d.y);

    const xExtent = d3.extent(allXValues);
    const yExtent = d3.extent(allYValues);

    const xRange = xExtent[1] - xExtent[0];
    const yRange = yExtent[1] - yExtent[0];

    const xPad = xRange === 0 ? 1 : Math.max(xRange * 0.03, 1);
    const yPad = yRange === 0 ? 1 : Math.max(yRange * 0.03, 1);

    const xScale = d3
      .scaleLinear()
      .domain([xExtent[0] - xPad, xExtent[1] + xPad]);
    const yScale = d3
      .scaleLinear()
      .domain([yExtent[0] - yPad, yExtent[1] + yPad]);

    const niceXDomain = xScale.nice().domain();
    const niceYDomain = yScale.nice().domain();

    return {
      xMin: niceXDomain[0],
      xMax: niceXDomain[1],
      yMin: niceYDomain[0],
      yMax: niceYDomain[1],
    };
  }, [allPoints, activePairs]);

  const perVariableAutoRanges = useMemo(() => {
    const ranges = {};

    const allVariables = new Set();
    allPairs.forEach((pair) => {
      allVariables.add(pair.x);
      allVariables.add(pair.y);
    });

    allVariables.forEach((variable) => {
      const variablePoints = allPoints.filter(
        (p) => p.xLabel === variable || p.yLabel === variable,
      );

      if (variablePoints.length === 0) {
        ranges[variable] = { min: 0, max: 1 };
      } else {
        const values = variablePoints.map((p) =>
          p.xLabel === variable ? p.x : p.y,
        );

        const extent = d3.extent(values);
        const range = extent[1] - extent[0];

        const pad = range === 0 ? 1 : Math.max(range * 0.05, 1);

        const scale = d3
          .scaleLinear()
          .domain([extent[0] - pad, extent[1] + pad]);
        const niceDomain = scale.nice().domain();

        ranges[variable] = {
          min: niceDomain[0],
          max: niceDomain[1],
        };
      }
    });

    return ranges;
  }, [allPoints, allPairs]);

  const perPairAutoRanges = useMemo(() => {
    const ranges = {};
    allPairs.forEach((pair) => {
      const pairPoints = allPoints.filter((p) => p.pairKey === pair.key);
      if (pairPoints.length === 0) {
        ranges[pair.key] = { xMin: 0, xMax: 1, yMin: 0, yMax: 1 };
      } else {
        const xValues = pairPoints.map((p) => p.x);
        const yValues = pairPoints.map((p) => p.y);

        const xExtent = d3.extent(xValues);
        const yExtent = d3.extent(yValues);

        const xRange = xExtent[1] - xExtent[0];
        const yRange = yExtent[1] - yExtent[0];

        const xPad = xRange === 0 ? 1 : Math.max(xRange * 0.05, 1);
        const yPad = yRange === 0 ? 1 : Math.max(yRange * 0.05, 1);

        const xScale = d3
          .scaleLinear()
          .domain([xExtent[0] - xPad, xExtent[1] + xPad]);
        const yScale = d3
          .scaleLinear()
          .domain([yExtent[0] - yPad, yExtent[1] + yPad]);

        const niceXDomain = xScale.nice().domain();
        const niceYDomain = yScale.nice().domain();

        ranges[pair.key] = {
          xMin: niceXDomain[0],
          xMax: niceXDomain[1],
          yMin: niceYDomain[0],
          yMax: niceYDomain[1],
        };
      }
    });
    return ranges;
  }, [allPoints, allPairs]);

  useEffect(() => {
    if (globalAutoRanges?.xMin != null && globalAutoRanges?.xMax != null) {
      setFixedXRange({
        xMin: globalAutoRanges.xMin,
        xMax: globalAutoRanges.xMax,
      });
      if (customXRange.min === "" && customXRange.max === "") {
        setCustomXRange({ min: "", max: "", auto: true });
      }
      if (customYRange.min === "" && customYRange.max === "") {
        setCustomYRange({ min: "", max: "", auto: true });
      }
    }
  }, [globalAutoRanges, activePairs]);

  const getEffectiveRanges = useCallback(() => {
    if (scaleMode === "perVariable") {
      const activePairsList = allPairs.filter((p) =>
        activePairs.includes(p.key),
      );
      if (activePairsList.length === 0)
        return { xMin: 0, xMax: 1, yMin: 0, yMax: 1 };

      const xRanges = activePairsList
        .map((p) => perVariableAutoRanges[p.x])
        .filter((r) => r);
      const yRanges = activePairsList
        .map((p) => perVariableAutoRanges[p.y])
        .filter((r) => r);

      if (xRanges.length === 0 || yRanges.length === 0)
        return { xMin: 0, xMax: 1, yMin: 0, yMax: 1 };

      const xMin = Math.min(...xRanges.map((r) => r.min));
      const xMax = Math.max(...xRanges.map((r) => r.max));
      const yMin = Math.min(...yRanges.map((r) => r.min));
      const yMax = Math.max(...yRanges.map((r) => r.max));

      return { xMin, xMax, yMin, yMax };
    } else if (scaleMode === "perPair" && currentPairKey) {
      const autoRanges = perPairAutoRanges[currentPairKey];
      const savedRanges = perPairRanges[currentPairKey];

      let xMin, xMax, yMin, yMax;
      if (savedRanges?.xRange?.auto || !savedRanges?.xRange?.min)
        xMin = autoRanges.xMin;
      else xMin = Number.parseFloat(savedRanges.xRange.min);
      if (savedRanges?.xRange?.auto || !savedRanges?.xRange?.max)
        xMax = autoRanges.xMax;
      else xMax = Number.parseFloat(savedRanges.xRange.max);
      if (savedRanges?.yRange?.auto || !savedRanges?.yRange?.min)
        yMin = autoRanges.yMin;
      else yMin = Number.parseFloat(savedRanges.yRange.min);
      if (savedRanges?.yRange?.auto || !savedRanges?.yRange?.max)
        yMax = autoRanges.yMax;
      else yMax = Number.parseFloat(savedRanges.yRange.max);

      return { xMin, xMax, yMin, yMax };
    } else {
      let xMin, xMax, yMin, yMax;
      const xAutoRange = globalAutoRanges;
      if (customXRange.auto || customXRange.min === "") xMin = xAutoRange.xMin;
      else xMin = Number.parseFloat(customXRange.min);
      if (customXRange.auto || customXRange.max === "") xMax = xAutoRange.xMax;
      else xMax = Number.parseFloat(customXRange.max);
      if (customYRange.auto || customYRange.min === "")
        yMin = globalAutoRanges.yMin;
      else yMin = Number.parseFloat(customYRange.min);
      if (customYRange.auto || customYRange.max === "")
        yMax = globalAutoRanges.yMax;
      else yMax = Number.parseFloat(customYRange.max);

      return { xMin, xMax, yMin, yMax };
    }
  }, [
    scaleMode,
    currentPairKey,
    perVariableAutoRanges,
    perPairAutoRanges,
    perPairRanges,
    globalAutoRanges,
    fixedXRange,
    customXRange,
    customYRange,
    allPairs,
    activePairs,
  ]);

  const effectiveRanges = useMemo(
    () => getEffectiveRanges(),
    [getEffectiveRanges],
  );

  const visibleAnalysisPoints = useMemo(() => {
    let points = allPoints.filter((pt) => activePairs.includes(pt.pairKey));
    if (scaleMode === "perPair" && currentPairKey) {
      points = points.filter((pt) => pt.pairKey === currentPairKey);
    }
    if (!effectiveRanges) return points;
    const { xMin, xMax, yMin, yMax } = effectiveRanges;
    return points.filter((pt) => {
      const withinX = pt.x >= xMin && pt.x <= xMax;
      const withinY = pt.y >= yMin && pt.y <= yMax;
      return withinX && withinY;
    });
  }, [allPoints, activePairs, scaleMode, currentPairKey, effectiveRanges]);

  const trendLinesData = useMemo(() => {
    const lines = {};
    for (const pair of allPairs) {
      lines[pair.key] = {};
      allDatasets.forEach((ds) => {
        if (
          !visibleDatasetNames.includes(ds.name) ||
          !chartSettings.showTrendLines
        ) {
          lines[pair.key][ds.name] = null;
          return;
        }
        const pts = visibleAnalysisPoints.filter(
          (p) => p.pairKey === pair.key && p.dataset === ds.name,
        );
        lines[pair.key][ds.name] =
          chartSettings.trendLineMode === "curve"
            ? calculateCurveFitTrendLine(pts)
            : calculateTrendLine(pts, pair.key);
      });
    }
    return lines;
  }, [
    allPairs,
    allDatasets,
    visibleDatasetNames,
    visibleAnalysisPoints,
    calculateTrendLine,
    calculateCurveFitTrendLine,
    chartSettings.showTrendLines,
    chartSettings.trendLineMode,
  ]);

  const handlePerPairRangeChange = useCallback(
    (pairKey, axis, field, value) => {
      setPerPairRanges((prev) => ({
        ...prev,
        [pairKey]: {
          ...prev[pairKey],
          [axis]: {
            ...prev[pairKey]?.[axis],
            [field]: value,
            auto:
              field === "auto" ? value : prev[pairKey]?.[axis]?.auto || false,
          },
        },
      }));
    },
    [],
  );

  const resetZoom = useCallback(() => {
    if (zoomRef.current && zoomRectRef.current) {
      const zoomRect = d3.select(zoomRectRef.current);
      zoomRect
        .transition()
        .duration(750)
        .call(zoomRef.current.transform, d3.zoomIdentity);
      setCurrentTransform(d3.zoomIdentity);
    }
  }, []);

  const zoomIn = useCallback(() => {
    if (zoomRef.current && zoomRectRef.current) {
      d3.select(zoomRectRef.current)
        .transition()
        .duration(300)
        .call(zoomRef.current.scaleBy, 1.5);
    }
  }, []);

  const zoomOut = useCallback(() => {
    if (zoomRef.current && zoomRectRef.current) {
      d3.select(zoomRectRef.current)
        .transition()
        .duration(300)
        .call(zoomRef.current.scaleBy, 1 / 1.5);
    }
  }, []);

  const resetAxisRanges = useCallback(() => {
    if (scaleMode === "perPair" && currentPairKey) {
      handlePerPairRangeChange(currentPairKey, "xRange", "auto", true);
      handlePerPairRangeChange(currentPairKey, "yRange", "auto", true);
      handlePerPairRangeChange(currentPairKey, "xRange", "min", "");
      handlePerPairRangeChange(currentPairKey, "xRange", "max", "");
      handlePerPairRangeChange(currentPairKey, "yRange", "min", "");
      handlePerPairRangeChange(currentPairKey, "yRange", "max", "");
    } else {
      setCustomXRange({ min: "", max: "", auto: true });
      setCustomYRange({ min: "", max: "", auto: true });
    }
  }, [scaleMode, currentPairKey, handlePerPairRangeChange]);

  const handleXRangeChange = useCallback(
    (field, value) => {
      if (scaleMode === "perPair" && currentPairKey) {
        handlePerPairRangeChange(currentPairKey, "xRange", field, value);
      } else {
        setCustomXRange((prev) => ({ ...prev, [field]: value, auto: false }));
      }
    },
    [scaleMode, currentPairKey, handlePerPairRangeChange],
  );

  const handleYRangeChange = useCallback(
    (field, value) => {
      if (scaleMode === "perPair" && currentPairKey) {
        handlePerPairRangeChange(currentPairKey, "yRange", field, value);
      } else {
        setCustomYRange((prev) => ({ ...prev, [field]: value, auto: false }));
      }
    },
    [scaleMode, currentPairKey, handlePerPairRangeChange],
  );

  const formatAxisValue = useCallback((value) => {
    if (Math.abs(value) > 1e12) {
      const date = new Date(value);
      if (!isNaN(date.getTime())) {
        const dateStr = date.toISOString().split("T")[0];
        const timeStr = date.toTimeString().split(" ")[0];
        return timeStr === "00:00:00" ? dateStr : `${dateStr} ${timeStr}`;
      }
    }
    return value.toFixed(2);
  }, []);

  const isXAxisDateTime = useMemo(() => {
    if (scaleMode === "perPair" && currentPairKey) {
      const xCol = currentPairKey.split("__")[0];
      return isDateTimeColumn(withProductData.concat(withoutProductData), xCol);
    }
    return selectedXVars.some((col) =>
      isDateTimeColumn(withProductData.concat(withoutProductData), col),
    );
  }, [
    currentPairKey,
    scaleMode,
    selectedXVars,
    withProductData,
    withoutProductData,
    isDateTimeColumn,
  ]);

  const isYAxisDateTime = useMemo(() => {
    if (scaleMode === "perPair" && currentPairKey) {
      const yCol = currentPairKey.split("__")[1];
      return isDateTimeColumn(withProductData.concat(withoutProductData), yCol);
    }
    return selectedYVars.some((col) =>
      isDateTimeColumn(withProductData.concat(withoutProductData), col),
    );
  }, [
    currentPairKey,
    scaleMode,
    selectedYVars,
    withProductData,
    withoutProductData,
    isDateTimeColumn,
  ]);

  const timestampToDateTimeLocal = (timestamp) => {
    if (timestamp == null || isNaN(timestamp)) return "";
    const date = new Date(timestamp);
    return date.toISOString().slice(0, 16);
  };

  const dateTimeLocalToTimestamp = (value) => {
    if (!value) return null;
    const timestamp = new Date(value).getTime();
    return isNaN(timestamp) ? null : timestamp;
  };

  // FIX: Reset custom ranges and active pairs when selected variables change
  useEffect(() => {
    // Reset custom ranges to auto so all data is visible
    setCustomXRange({ min: "", max: "", auto: true });
    setCustomYRange({ min: "", max: "", auto: true });
    // Ensure all pairs are active (this also happens in the allPairs effect, but we do it here for safety)
    setActivePairs(allPairs.map((p) => p.key));
    // Reset currentPairKey to null to avoid any stale pair filtering
    setCurrentPairKey(null);
  }, [selectedXVars, selectedYVars, allPairs]);

  // --- NEW: Dynamic chart height for individual view with equal panel sizes ---
  const [chartHeight, setChartHeight] = useState(chartOnly ? 340 : 500);
  const [chartWidth, setChartWidth] = useState(0);
  const chartMounted = allPoints.length > 0;
  const getChartMargins = useCallback(
    (width) =>
      width < 600
        ? { top: 64, right: 32, bottom: 64, left: 64 }
        : { top: 80, right: 60, bottom: 80, left: 80 },
    [],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let resizeFrame = 0;
    const setMeasuredChartWidth = (width) => {
      const viewportWidth = document.documentElement.clientWidth;
      const constrainedWidth =
        width > 0 && viewportWidth > 0 ? Math.min(width, viewportWidth) : width;
      const nextWidth = Math.round(constrainedWidth);
      setChartWidth((currentWidth) =>
        currentWidth === nextWidth ? currentWidth : nextWidth,
      );
    };

    const scheduleChartWidthUpdate = () => {
      if (resizeFrame) cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        const currentContainer = containerRef.current;
        if (currentContainer) {
          setMeasuredChartWidth(currentContainer.clientWidth);
        }
      });
    };

    scheduleChartWidthUpdate();
    const resizeObserver = new ResizeObserver(scheduleChartWidthUpdate);
    resizeObserver.observe(container);
    if (container.parentElement)
      resizeObserver.observe(container.parentElement);
    const visualViewport = window.visualViewport;
    window.addEventListener("resize", scheduleChartWidthUpdate);
    window.addEventListener("orientationchange", scheduleChartWidthUpdate);
    visualViewport?.addEventListener("resize", scheduleChartWidthUpdate);
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", scheduleChartWidthUpdate);
      window.removeEventListener("orientationchange", scheduleChartWidthUpdate);
      visualViewport?.removeEventListener("resize", scheduleChartWidthUpdate);
      if (resizeFrame) cancelAnimationFrame(resizeFrame);
    };
  }, [chartMounted, datasetView]);

  useEffect(() => {
    const activePairObjects = allPairs.filter((p) =>
      activePairs.includes(p.key),
    );
    const useStackedPanels =
      datasetView === "individual" && activePairObjects.length > 1;

    if (useStackedPanels) {
      const BASE_HEIGHT = 500;
      const MARGIN_TOP = 80;
      const MARGIN_BOTTOM = 80;
      const PANEL_GAP = 40;
      const panelCount = activePairObjects.length;
      const panelHeight = BASE_HEIGHT - MARGIN_TOP - MARGIN_BOTTOM; // 340
      const totalPlotHeight =
        panelHeight * panelCount + PANEL_GAP * (panelCount - 1);
      const totalHeight = MARGIN_TOP + MARGIN_BOTTOM + totalPlotHeight;
      setChartHeight(totalHeight);
    } else {
      setChartHeight(chartOnly ? 340 : 500);
    }
  }, [chartOnly, datasetView, activePairs, allPairs]);

  // Ensure container height is updated
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.style.height = `${chartHeight}px`;
    }
  }, [chartHeight]);

  // --- END dynamic height ---

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;
    const width = chartWidth || containerRef.current.clientWidth || 700;
    const height = containerRef.current.clientHeight || chartHeight;
    const baseMargin = getChartMargins(width);
    d3.select(svgRef.current).selectAll("*").remove();
    const svg = d3
      .select(svgRef.current)
      .attr("width", width)
      .attr("height", height);
    setCurrentTransform(d3.zoomIdentity);

    const activePairObjects = allPairs.filter((p) =>
      activePairs.includes(p.key),
    );

    const useDualYAxis = false;
    const useStackedPanels =
      datasetView === "individual" && activePairObjects.length > 1;
    const extraLeft = useStackedPanels ? (width < 600 ? 24 : 40) : 0;
    const margin = { ...baseMargin, left: baseMargin.left + extraLeft };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const { xMin, xMax, yMin, yMax } = getEffectiveRanges();
    const xScale = d3.scaleLinear().domain([xMin, xMax]).range([0, plotWidth]);
    const plotGroup = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`)
      .attr("class", "plot-group");

    const defs = svg.append("defs");
    const plotGradient = defs
      .append("linearGradient")
      .attr("id", "multivariate-plot-gradient")
      .attr("x1", "0%")
      .attr("y1", "0%")
      .attr("x2", "0%")
      .attr("y2", "100%");
    plotGradient
      .append("stop")
      .attr("offset", "0%")
      .attr("stop-color", "#FFFFFF");
    plotGradient
      .append("stop")
      .attr("offset", "100%")
      .attr("stop-color", "#F8FAFC");

    defs
      .append("clipPath")
      .attr("id", "plot-clip")
      .append("rect")
      .attr("x", 0)
      .attr("y", 0)
      .attr("width", plotWidth)
      .attr("height", plotHeight);

    const gridGroup = plotGroup
      .append("g")
      .attr("class", "grid-group")
      .attr("clip-path", "url(#plot-clip)");
    const tickCount = width < 600 ? 5 : 8;
    const PANEL_GAP = 40;
    const panelCount = useStackedPanels ? activePairObjects.length : 1;
    // In stacked mode, each panel should have the same height as the combined plot (340px)
    // We define panelHeight as the plot height that a single combined chart would have (500 - 80 - 80 = 340)
    const BASE_HEIGHT = 500;
    const BASE_MARGIN_TOP = 80;
    const BASE_MARGIN_BOTTOM = 80;
    const combinedPlotHeight =
      BASE_HEIGHT - BASE_MARGIN_TOP - BASE_MARGIN_BOTTOM; // 340
    const panelHeight = useStackedPanels ? combinedPlotHeight : plotHeight;
    const totalPlotHeight = useStackedPanels
      ? panelHeight * panelCount + PANEL_GAP * (panelCount - 1)
      : plotHeight;

    const applyChartStyles = () => {
      plotGroup
        .selectAll(
          ".grid-group line, [class*='grid-x-'] line, [class*='grid-y-'] line",
        )
        .style("stroke", "#DCE5F0")
        .style("stroke-opacity", 1)
        .style("stroke-dasharray", "3,5")
        .style("opacity", 0.65);
      plotGroup
        .selectAll(
          ".grid-group path, [class*='grid-x-'] path, [class*='grid-y-'] path",
        )
        .style("stroke", "none");
      plotGroup
        .selectAll(
          ".x-axis, .y-axis, .y-axis-left, .y-axis-right, [class*='y-axis-']",
        )
        .selectAll("path")
        .style("stroke", "#94A3B8")
        .style("stroke-width", 1);
      plotGroup
        .selectAll(
          ".x-axis, .y-axis, .y-axis-left, .y-axis-right, [class*='y-axis-']",
        )
        .selectAll(".tick line")
        .style("stroke", "#CBD5E1");
      plotGroup
        .selectAll(
          ".x-axis, .y-axis, .y-axis-left, .y-axis-right, [class*='y-axis-']",
        )
        .selectAll(".tick text")
        .style("fill", "#475569")
        .style("font-size", width < 600 ? "9px" : "11px")
        .style("font-family", "Inter, ui-sans-serif, system-ui, sans-serif");
      plotGroup
        .selectAll(".panel-title")
        .style("font-family", "Inter, ui-sans-serif, system-ui, sans-serif");
    };

    plotGroup
      .append("rect")
      .attr("class", "plot-surface")
      .attr("width", plotWidth)
      .attr("height", totalPlotHeight)
      .attr("rx", 12)
      .attr("fill", "url(#multivariate-plot-gradient)")
      .attr("stroke", "#E2E8F0")
      .attr("stroke-width", 1)
      .lower();

    const yTickCount = useStackedPanels
      ? Math.max(2, Math.min(5, Math.floor(panelHeight / 35)))
      : width < 600
        ? 5
        : 8;

    const originalXScale = xScale.copy();
    let originalXScalePerPair = {};
    const originalYScales = {};

    const drawAreaUnderLine = (
      group,
      points,
      xSc,
      ySc,
      datasetColor,
      opacity,
    ) => {
      if (!points || points.length < 2) return;

      const areaGenerator = d3
        .area()
        .x((d) => xSc(d.x))
        .y0(Math.min(ySc.range()[0], panelHeight))
        .y1((d) => Math.max(0, ySc(d.y)))
        .curve(d3.curveMonotoneX);

      group
        .append("path")
        .datum(points)
        .attr("class", "area-under-line")
        .attr("d", areaGenerator)
        .attr("clip-path", "url(#plot-clip)")
        .style("fill", datasetColor)
        .style("fill-opacity", opacity)
        .style("stroke", "none");
    };

    const drawConnectingLine = (
      group,
      points,
      xSc,
      ySc,
      pairColor,
      strokeWidth,
    ) => {
      if (!points || points.length < 2) return;

      const lineGenerator = d3
        .line()
        .x((d) => xSc(d.x))
        .y((d) => ySc(d.y))
        .curve(d3.curveMonotoneX);

      group
        .append("path")
        .datum(points)
        .attr("class", "connecting-line")
        .attr("d", lineGenerator)
        .attr("clip-path", "url(#plot-clip)")
        .style("fill", "none")
        .style("stroke", pairColor)
        .style("stroke-width", strokeWidth)
        .style("stroke-opacity", 0.8);
    };

    const drawPairTrendLines = (
      pair,
      xSc,
      ySc,
      group,
      clipPathId = "plot-clip",
    ) => {
      const pairClass = sanitizeClassName(pair.key);
      allDatasets.forEach((ds) => {
        if (!visibleDatasetNames.includes(ds.name)) return;
        const trend = trendLinesData[pair.key]?.[ds.name];
        if (!trend || trend.length < 2) return;
        const dsClass = sanitizeClassName(ds.name);
        const color = getTrendLineColor(pair.key, ds.name);

        if (chartSettings.trendLineMode === "curve") {
          const lineGen = d3
            .line()
            .x((d) => xSc(d.x))
            .y((d) => ySc(d.y))
            .curve(d3.curveMonotoneX);
          group
            .append("path")
            .attr(
              "class",
              `trend-line-${pairClass} trend-line-${dsClass}-${pairClass}`,
            )
            .attr("d", lineGen(trend))
            .attr("clip-path", `url(#${clipPathId})`)
            .style("fill", "none")
            .style("stroke", color)
            .style("stroke-width", 2.5)
            .style("stroke-dasharray", "5,5")
            .style("opacity", 0.9);
        } else {
          group
            .append("line")
            .attr(
              "class",
              `trend-line-${pairClass} trend-line-${dsClass}-${pairClass}`,
            )
            .attr("x1", xSc(trend[0].x))
            .attr("y1", ySc(trend[0].y))
            .attr("x2", xSc(trend[trend.length - 1].x))
            .attr("y2", ySc(trend[trend.length - 1].y))
            .attr("clip-path", `url(#${clipPathId})`)
            .style("stroke", color)
            .style("stroke-width", 2)
            .style("stroke-dasharray", "5,5")
            .style("opacity", 0.9);
        }
      });
    };

    const drawScatterPoints = (
      group,
      points,
      xSc,
      ySc,
      color,
      size = 2,
      opacity,
    ) => {
      if (!points || points.length === 0) return;
      group
        .selectAll(null)
        .data(points)
        .enter()
        .append("circle")
        .attr("class", "scatter-point")
        .attr("cx", (d) => {
          const offset = getSeriesVisualOffset(d.pairKey, d.dataset);
          return xSc(d.x) + offset.dx;
        })
        .attr("cy", (d) => {
          const offset = getSeriesVisualOffset(d.pairKey, d.dataset);
          return ySc(d.y) + offset.dy;
        })
        .attr("r", size)
        .style("fill", color)
        .style("fill-opacity", opacity)
        .style("stroke", "#FFFFFF")
        .style("stroke-opacity", opacity)
        .style("stroke-width", Math.max(1.25, size * 0.3));
    };

    const useCanvasForPoints = false;

    const drawLinesAndAreas = (
      group,
      points,
      xSc,
      ySc,
      datasetColor,
      pairColor,
      dataset,
      pairKey,
    ) => {
      if (!points || points.length < 2) return;

      const sortedPoints = [...points].sort((a, b) => a.x - b.x);

      if (showArea) {
        drawAreaUnderLine(
          group,
          sortedPoints,
          xSc,
          ySc,
          datasetColor,
          areaOpacity,
        );
      }

      if (showLines) {
        drawConnectingLine(group, sortedPoints, xSc, ySc, pairColor, lineWidth);
      }
    };

    const drawStackedPanels = () => {
      activePairObjects.forEach((pair, index) => {
        const pairDomain = perPairAutoRanges[pair.key] || {
          xMin: 0,
          xMax: 1,
          yMin: 0,
          yMax: 1,
        };
        const xScalePair = d3
          .scaleLinear()
          .domain([pairDomain.xMin, pairDomain.xMax])
          .range([0, plotWidth]);
        const yScale = d3
          .scaleLinear()
          .domain([pairDomain.yMin, pairDomain.yMax])
          .range([panelHeight, 0]);
        originalYScales[pair.key] = yScale.copy();
        originalXScalePerPair[pair.key] = xScalePair.copy();

        const panelClipId = `panel-clip-${index}`;
        svg
          .select("defs")
          .append("clipPath")
          .attr("id", panelClipId)
          .append("rect")
          .attr("x", 0)
          .attr("y", 0)
          .attr("width", plotWidth)
          .attr("height", panelHeight);

        const panelClass = sanitizeClassName(pair.key);
        const panelGroup = plotGroup
          .append("g")
          .attr(
            "transform",
            `translate(0,${index * (panelHeight + PANEL_GAP)})`,
          )
          .attr("class", `panel-${panelClass}`);
        const clippedGroup = panelGroup
          .append("g")
          .attr("clip-path", `url(#${panelClipId})`);

        if (showLines || showArea || datasetView === "individual") {
          allDatasets.forEach((ds) => {
            if (!visibleDatasetNames.includes(ds.name)) return;
            const pts = (datasetPointsByName[ds.name] || [])
              .filter((p) => p.pairKey === pair.key)
              .sort((a, b) => a.x - b.x);
            const datasetColorForDraw = getPointColor(pair.key, ds.name);
            drawLinesAndAreas(
              clippedGroup,
              pts,
              xScalePair,
              yScale,
              datasetColorForDraw,
              getPairBaseColor(pair.key),
              ds.name,
              pair.key,
            );
          });
        }

        if (chartSettings.showGrid) {
          panelGroup
            .append("g")
            .attr("class", `grid-x-${panelClass}`)
            .attr("transform", `translate(0,${panelHeight})`)
            .call(
              d3
                .axisBottom(xScalePair)
                .ticks(4)
                .tickSize(-panelHeight)
                .tickFormat(""),
            )
            .selectAll("line")
            .style("stroke-dasharray", "3,3")
            .style("opacity", 0.15);

          panelGroup
            .append("g")
            .attr("class", `grid-y-${panelClass}`)
            .call(
              d3
                .axisLeft(yScale)
                .ticks(yTickCount)
                .tickSize(-plotWidth)
                .tickFormat(""),
            )
            .selectAll("line")
            .style("stroke-dasharray", "3,3")
            .style("opacity", 0.15);
        }

        panelGroup
          .append("g")
          .attr("class", `y-axis y-axis-${panelClass}`)
          .call(
            d3
              .axisLeft(yScale)
              .ticks(yTickCount)
              .tickFormat((d) => formatAxisValue(d))
              .tickPadding(6),
          )
          .selectAll("text")
          .style("font-size", width < 600 ? "9px" : "11px");

        panelGroup
          .append("g")
          .attr("class", `x-axis x-axis-${panelClass}`)
          .attr("transform", `translate(0,${panelHeight})`)
          .call(
            d3
              .axisBottom(xScalePair)
              .ticks(tickCount)
              .tickFormat((d) => formatAxisValue(d)),
          )
          .selectAll("text")
          .style("font-size", width < 600 ? "9px" : "11px");

        panelGroup
          .append("text")
          .attr("class", "panel-title")
          .attr("x", 6)
          .attr("y", 14)
          .style("font-size", "12px")
          .style("font-weight", "600")
          .style("fill", "#333")
          .text(`${pair.x} vs ${pair.y}`);

        if (chartSettings.showTrendLines) {
          drawPairTrendLines(pair, xScalePair, yScale, panelGroup, panelClipId);
        }
      });
    };

    const drawSinglePanel = () => {
      const useDualYAxis = false;

      if (useDualYAxis) {
        const yVar1 = selectedYVars[0];
        const yVar2 = selectedYVars[1];

        const pointsForY1 = allPoints.filter((p) =>
          p.pairKey.endsWith(`__${yVar1}`),
        );
        const pointsForY2 = allPoints.filter((p) =>
          p.pairKey.endsWith(`__${yVar2}`),
        );

        const y1Min = d3.min(pointsForY1, (d) => d.y) || 0;
        const y1Max = d3.max(pointsForY1, (d) => d.y) || 1;
        const y2Min = d3.min(pointsForY2, (d) => d.y) || 0;
        const y2Max = d3.max(pointsForY2, (d) => d.y) || 1;

        const yScaleLeft = d3
          .scaleLinear()
          .domain([y1Min, y1Max])
          .range([plotHeight, 0]);
        const yScaleRight = d3
          .scaleLinear()
          .domain([y2Min, y2Max])
          .range([plotHeight, 0]);

        originalYScales.left = yScaleLeft.copy();
        originalYScales.right = yScaleRight.copy();

        if (showLines || showArea || datasetView === "individual") {
          const pairsToDraw =
            scaleMode === "perPair" && currentPairKey
              ? allPairs.filter((p) => p.key === currentPairKey)
              : allPairs;
          const activePairsToDraw = pairsToDraw.filter((p) =>
            activePairs.includes(p.key),
          );

          const showAreaInThisPanel = showArea && activePairsToDraw.length <= 1;

          for (const pair of activePairsToDraw) {
            allDatasets.forEach((ds) => {
              if (!visibleDatasetNames.includes(ds.name)) return;
              const pts = (datasetPointsByName[ds.name] || [])
                .filter((p) => p.pairKey === pair.key)
                .sort((a, b) => a.x - b.x);
              const datasetColorForDraw = getPointColor(pair.key, ds.name);
              drawLinesAndAreas(
                plotGroup,
                pts,
                xScale,
                yScale,
                datasetColorForDraw,
                getPairBaseColor(pair.key),
                ds.name,
                pair.key,
                showAreaInThisPanel,
              );
            });
          }
        }

        if (chartSettings.showGrid) {
          gridGroup
            .append("g")
            .attr("class", "grid-x")
            .attr("transform", `translate(0,${plotHeight})`)
            .call(
              d3
                .axisBottom(xScale)
                .ticks(tickCount)
                .tickSize(-plotHeight)
                .tickFormat(""),
            )
            .selectAll("line")
            .style("stroke-dasharray", "3,3")
            .style("opacity", 0.3);
          gridGroup
            .append("g")
            .attr("class", "grid-y-left")
            .call(
              d3
                .axisLeft(yScaleLeft)
                .ticks(tickCount)
                .tickSize(-plotWidth)
                .tickFormat(""),
            )
            .selectAll("line")
            .style("stroke-dasharray", "3,3")
            .style("opacity", 0.3);
        }

        const drawTrendLinesDual = (xSc, yScLeft, yScRight) => {
          plotGroup.selectAll('[class*="trend-line-"]').remove();
          const pairsToDraw =
            scaleMode === "perPair" && currentPairKey
              ? allPairs.filter((p) => p.key === currentPairKey)
              : allPairs;

          for (const pair of pairsToDraw) {
            const isY1 = pair.y === yVar1;
            const ySc = isY1 ? yScLeft : yScRight;
            drawPairTrendLines(pair, xSc, ySc, plotGroup, "plot-clip");
          }
        };

        const zoom = d3
          .zoom()
          .scaleExtent([0.5, 50])
          .extent([
            [0, 0],
            [plotWidth, plotHeight],
          ])
          .on("zoom", (event) => {
            const { transform } = event;
            setCurrentTransform(transform);
            const newX = transform.rescaleX(originalXScale);
            const newYLeft = transform.rescaleY(originalYScales.left);
            const newYRight = transform.rescaleY(originalYScales.right);
            plotGroup.select(".x-axis").call(
              d3
                .axisBottom(newX)
                .ticks(tickCount)
                .tickFormat((d) => formatAxisValue(d)),
            );
            plotGroup.select(".y-axis-left").call(
              d3
                .axisLeft(newYLeft)
                .ticks(tickCount)
                .tickFormat((d) => formatAxisValue(d)),
            );
            plotGroup.select(".y-axis-right").call(
              d3
                .axisRight(newYRight)
                .ticks(tickCount)
                .tickFormat((d) => formatAxisValue(d)),
            );
            if (chartSettings.showTrendLines)
              drawTrendLinesDual(newX, newYLeft, newYRight);
            if (chartSettings.showGrid) {
              plotGroup
                .select(".grid-x")
                .call(
                  d3
                    .axisBottom(newX)
                    .ticks(tickCount)
                    .tickSize(-plotHeight)
                    .tickFormat(""),
                );
              plotGroup
                .select(".grid-y-left")
                .call(
                  d3
                    .axisLeft(newYLeft)
                    .ticks(tickCount)
                    .tickSize(-plotWidth)
                    .tickFormat(""),
                );
            }
            applyChartStyles();
          });

        zoomRef.current = zoom;
        const zoomRect = plotGroup
          .append("rect")
          .attr("width", plotWidth)
          .attr("height", plotHeight)
          .style("fill", "none")
          .style("pointer-events", "all")
          .call(zoom);
        zoomRectRef.current = zoomRect.node();

        plotGroup
          .append("g")
          .attr("class", "x-axis")
          .attr("transform", `translate(0,${plotHeight})`)
          .call(
            d3
              .axisBottom(xScale)
              .ticks(tickCount)
              .tickFormat((d) => formatAxisValue(d)),
          );
        plotGroup
          .append("g")
          .attr("class", "y-axis-left")
          .call(
            d3
              .axisLeft(yScaleLeft)
              .ticks(tickCount)
              .tickFormat((d) => formatAxisValue(d)),
          );
        plotGroup
          .append("g")
          .attr("class", "y-axis-right")
          .attr("transform", `translate(${plotWidth},0)`)
          .call(
            d3
              .axisRight(yScaleRight)
              .ticks(tickCount)
              .tickFormat((d) => formatAxisValue(d)),
          );

        if (chartSettings.showTrendLines)
          drawTrendLinesDual(xScale, yScaleLeft, yScaleRight);
      } else {
        const yScale = d3
          .scaleLinear()
          .domain([yMin, yMax])
          .range([plotHeight, 0]);
        originalYScales.single = yScale.copy();

        if (showLines || showArea || datasetView === "individual") {
          const pairsToDraw =
            scaleMode === "perPair" && currentPairKey
              ? allPairs.filter((p) => p.key === currentPairKey)
              : allPairs;

          for (const pair of pairsToDraw) {
            if (!activePairs.includes(pair.key)) continue;
            allDatasets.forEach((ds) => {
              if (!visibleDatasetNames.includes(ds.name)) return;
              const pts = (datasetPointsByName[ds.name] || [])
                .filter((p) => p.pairKey === pair.key)
                .sort((a, b) => a.x - b.x);
              const datasetColorForDraw = getPointColor(pair.key, ds.name);
              drawLinesAndAreas(
                plotGroup,
                pts,
                xScale,
                yScale,
                datasetColorForDraw,
                getPairBaseColor(pair.key),
                ds.name,
                pair.key,
              );
              if (datasetView === "individual") {
                if (!useCanvasForPoints)
                  drawScatterPoints(
                    plotGroup,
                    pts,
                    xScale,
                    yScale,
                    getPointColor(pair.key, ds.name),
                    chartSettings.pointSize || 3,
                    chartSettings.opacity,
                  );
              }
            });
          }
        }

        if (chartSettings.showGrid) {
          gridGroup
            .append("g")
            .attr("class", "grid-x")
            .attr("transform", `translate(0,${plotHeight})`)
            .call(
              d3
                .axisBottom(xScale)
                .ticks(tickCount)
                .tickSize(-plotHeight)
                .tickFormat(""),
            )
            .selectAll("line")
            .style("stroke-dasharray", "3,3")
            .style("opacity");
          gridGroup
            .append("g")
            .attr("class", "grid-y")
            .call(
              d3
                .axisLeft(yScale)
                .ticks(tickCount)
                .tickSize(-plotWidth)
                .tickFormat(""),
            )
            .selectAll("line")
            .style("stroke-dasharray", "3,3")
            .style("opacity");
        }

        const drawTrendLines = (xSc, ySc) => {
          plotGroup.selectAll('[class*="trend-line-"]').remove();
          const pairsToDraw =
            scaleMode === "perPair" && currentPairKey
              ? allPairs.filter((p) => p.key === currentPairKey)
              : allPairs;

          for (const pair of pairsToDraw) {
            drawPairTrendLines(pair, xSc, ySc, plotGroup, "plot-clip");
          }
        };

        const zoom = d3
          .zoom()
          .scaleExtent([0.5, 50])
          .extent([
            [0, 0],
            [plotWidth, plotHeight],
          ])
          .on("zoom", (event) => {
            const { transform } = event;
            setCurrentTransform(transform);
            const newX = transform.rescaleX(originalXScale);
            const newY = transform.rescaleY(originalYScales.single);
            plotGroup.select(".x-axis").call(
              d3
                .axisBottom(newX)
                .ticks(tickCount)
                .tickFormat((d) => formatAxisValue(d)),
            );
            plotGroup.select(".y-axis").call(
              d3
                .axisLeft(newY)
                .ticks(tickCount)
                .tickFormat((d) => formatAxisValue(d)),
            );
            if (chartSettings.showTrendLines) drawTrendLines(newX, newY);
            if (chartSettings.showGrid) {
              plotGroup
                .select(".grid-x")
                .call(
                  d3
                    .axisBottom(newX)
                    .ticks(tickCount)
                    .tickSize(-plotHeight)
                    .tickFormat(""),
                );
              plotGroup
                .select(".grid-y")
                .call(
                  d3
                    .axisLeft(newY)
                    .ticks(tickCount)
                    .tickSize(-plotWidth)
                    .tickFormat(""),
                );
            }
            applyChartStyles();
          });

        zoomRef.current = zoom;
        const zoomRect = plotGroup
          .append("rect")
          .attr("width", plotWidth)
          .attr("height", plotHeight)
          .style("fill", "none")
          .style("pointer-events", "all")
          .call(zoom);
        zoomRectRef.current = zoomRect.node();

        plotGroup
          .append("g")
          .attr("class", "x-axis")
          .attr("transform", `translate(0,${plotHeight})`)
          .call(
            d3
              .axisBottom(xScale)
              .ticks(tickCount)
              .tickFormat((d) => formatAxisValue(d)),
          );
        plotGroup
          .append("g")
          .attr("class", "y-axis")
          .call(
            d3
              .axisLeft(yScale)
              .ticks(tickCount)
              .tickFormat((d) => formatAxisValue(d)),
          );

        if (chartSettings.showTrendLines) drawTrendLines(xScale, yScale);
      }
    };

    if (useStackedPanels) {
      drawStackedPanels();

      // Zoom on the entire plot area (totalPlotHeight)
      const zoom = d3
        .zoom()
        .scaleExtent([0.5, 50])
        .extent([
          [0, 0],
          [plotWidth, totalPlotHeight],
        ])
        .on("zoom", (event) => {
          const { transform } = event;
          setCurrentTransform(transform);
          const newX = transform.rescaleX(originalXScale);

          activePairObjects.forEach((pair) => {
            const sanitized = sanitizeClassName(pair.key);
            const yScale = originalYScales[pair.key];
            const newY = transform.rescaleY(yScale);
            const origX =
              originalXScalePerPair && originalXScalePerPair[pair.key]
                ? originalXScalePerPair[pair.key]
                : originalXScale;
            const newXForPair = transform.rescaleX(origX);
            const panelGroup = plotGroup.selectAll("g").filter(function () {
              return (
                this.classList && this.classList.contains(`panel-${sanitized}`)
              );
            });
            const panelClipId = `panel-clip-${activePairObjects.findIndex((p) => p.key === pair.key)}`;

            plotGroup
              .selectAll("g")
              .filter(function () {
                return (
                  this.classList &&
                  this.classList.contains(`y-axis-${sanitized}`)
                );
              })
              .call(
                d3
                  .axisLeft(newY)
                  .ticks(yTickCount)
                  .tickFormat((d) => formatAxisValue(d)),
              );

            panelGroup.selectAll(".connecting-line, .area-under-line").remove();
            if (showLines || showArea) {
              allDatasets.forEach((ds) => {
                if (!visibleDatasetNames.includes(ds.name)) return;
                const pts = (datasetPointsByName[ds.name] || [])
                  .filter((p) => p.pairKey === pair.key)
                  .sort((a, b) => a.x - b.x);
                const datasetColorForDraw = getPointColor(pair.key, ds.name);
                const clippedGroup = panelGroup.select(
                  `g[clip-path="url(#${panelClipId})"]`,
                );
                drawLinesAndAreas(
                  clippedGroup,
                  pts,
                  newXForPair,
                  newY,
                  datasetColorForDraw,
                  getPairBaseColor(pair.key),
                  ds.name,
                  pair.key,
                );
              });
            }

            plotGroup.selectAll(`.trend-line-${sanitized}`).remove();
            if (chartSettings.showTrendLines) {
              drawPairTrendLines(
                pair,
                newXForPair,
                newY,
                panelGroup,
                panelClipId,
              );
            }
          });
          if (chartSettings.showGrid) {
            activePairObjects.forEach((pair) => {
              const sanitized = sanitizeClassName(pair.key);
              const panelGroup = plotGroup.selectAll("g").filter(function () {
                return (
                  this.classList &&
                  this.classList.contains(`panel-${sanitized}`)
                );
              });
              const yScale = originalYScales[pair.key];
              const newY = transform.rescaleY(yScale);
              panelGroup
                .selectAll("g")
                .filter(function () {
                  return (
                    this.classList &&
                    this.classList.contains(`grid-x-${sanitized}`)
                  );
                })
                .call(
                  d3
                    .axisBottom(newX)
                    .ticks(4)
                    .tickSize(-panelHeight)
                    .tickFormat(""),
                );
              panelGroup
                .selectAll("g")
                .filter(function () {
                  return (
                    this.classList &&
                    this.classList.contains(`grid-y-${sanitized}`)
                  );
                })
                .call(
                  d3
                    .axisLeft(newY)
                    .ticks(yTickCount)
                    .tickSize(-plotWidth)
                    .tickFormat(""),
                );
            });
          }
          applyChartStyles();
        });

      zoomRef.current = zoom;
      const zoomRect = plotGroup
        .append("rect")
        .attr("width", plotWidth)
        .attr("height", totalPlotHeight)
        .style("fill", "none")
        .style("pointer-events", "all")
        .call(zoom);
      zoomRectRef.current = zoomRect.node();
    } else {
      drawSinglePanel();
    }

    plotGroup
      .append("text")
      .attr("x", plotWidth / 2)
      .attr("y", plotHeight + 40)
      .style("text-anchor", "middle")
      .style("font-size", width < 600 ? "11px" : "13px")
      .style("font-weight", "700")
      .style("fill", "#334155")
      .style("font-family", "Inter, ui-sans-serif, system-ui, sans-serif")
      .text(() => {
        if (scaleMode === "perPair" && currentPairKey) {
          return `X: ${currentPairKey.split("__")[0]}`;
        } else if (selectedXVars.length > 0) {
          return `X: ${selectedXVars.join(", ")}`;
        } else {
          return "X Variables";
        }
      });
    plotGroup
      .append("text")
      .attr("transform", "rotate(-90)")
      .attr("x", -plotHeight / 2)
      .attr("y", width < 600 ? -40 : -60)
      .style("text-anchor", "middle")
      .style("font-size", width < 600 ? "11px" : "13px")
      .style("font-weight", "700")
      .style("fill", "#334155")
      .style("font-family", "Inter, ui-sans-serif, system-ui, sans-serif")
      .text(() => {
        if (datasetView === "individual" && useStackedPanels) {
          return selectedYVars.length > 0
            ? `Y: ${selectedYVars.join(" / ")}`
            : "Y Variables (Individual Panels)";
        } else if (scaleMode === "perPair" && currentPairKey) {
          return `Y: ${currentPairKey.split("__")[1]}`;
        } else if (selectedYVars.length > 0) {
          return `Y: ${selectedYVars.join(", ")}`;
        } else {
          return "Y Variables";
        }
      });

    svg
      .append("text")
      .attr("x", width < 600 ? 12 : width / 2)
      .attr("y", 28)
      .attr("text-anchor", width < 600 ? "start" : "middle")
      .style("font-size", width < 600 ? "12px" : "17px")
      .style("font-weight", "700")
      .style("fill", "#0F172A")
      .style("font-family", "Inter, ui-sans-serif, system-ui, sans-serif")
      .text(() => {
        if (width < 600) return "Scatter Plot";
        let title = "Multi-Variate Scatter Plot";
        if (datasetView === "individual" && useStackedPanels) {
          title += " — Individual Panels";
        } else if (scaleMode === "perPair" && currentPairKey) {
          title += ` - ${currentPairKey.replace("__", " vs ")}`;
        } else if (scaleMode === "global") {
          title += " (All Selected Pairs - Dynamic Scaling)";
        } else if (scaleMode === "perVariable") {
          title += " (Per-Variable Scaling)";
        }
        return title;
      });

    applyChartStyles();
  }, [
    getEffectiveRanges,
    formatAxisValue,
    chartSettings.showGrid,
    datasetView,
    chartSettings.showTrendLines,
    chartSettings.trendLineMode,
    trendLinesData,
    allPairs,
    getTrendLineColor,
    getPointColor,
    getSeriesVisualOffset,
    pairColorMap,
    perPairAutoRanges,
    activePairs,
    scaleMode,
    currentPairKey,
    showLines,
    showArea,
    areaOpacity,
    lineWidth,
    datasetPointsByName,
    datasetColors,
    allDatasets,
    visibleDatasetNames,
    selectedYVars,
    chartHeight,
    chartWidth,
    getChartMargins,
  ]);

  const updateCanvasPoints = useCallback(() => {
    if (!canvasRef.current || !containerRef.current) return;
    const canvas = canvasRef.current;
    const width = chartWidth || containerRef.current.clientWidth || 700;
    const height = chartHeight || containerRef.current.clientHeight;
    const pixelRatio = window.devicePixelRatio || 1;
    const backingWidth = Math.round(width * pixelRatio);
    const backingHeight = Math.round(height * pixelRatio);
    if (canvas.width !== backingWidth) canvas.width = backingWidth;
    if (canvas.height !== backingHeight) canvas.height = backingHeight;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const margin = getChartMargins(width);
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const activePairObjects = allPairs.filter((p) =>
      activePairs.includes(p.key),
    );
    const useDualYAxis = false;
    const useStackedPanels =
      datasetView === "individual" && activePairObjects.length > 1;
    const { xMin, xMax, yMin, yMax } = getEffectiveRanges();
    const xScale = d3.scaleLinear().domain([xMin, xMax]).range([0, plotWidth]);
    const chartTransform = zoomRectRef.current
      ? d3.zoomTransform(zoomRectRef.current)
      : d3.zoomIdentity;
    const transformedXScale = chartTransform.rescaleX(xScale);

    let transformedYScales = {};
    let transformedXScalesPerPair = {};
    let panelHeight = plotHeight;
    let pairIndexMap = {};

    const PANEL_GAP = 40;
    if (useStackedPanels) {
      const BASE_HEIGHT = 500;
      const BASE_MARGIN_TOP = 80;
      const BASE_MARGIN_BOTTOM = 80;
      const combinedPlotHeight =
        BASE_HEIGHT - BASE_MARGIN_TOP - BASE_MARGIN_BOTTOM;
      panelHeight = combinedPlotHeight; // each panel has same height as combined
      activePairObjects.forEach((pair, index) => {
        const yDomain = perPairAutoRanges[pair.key] || { yMin: 0, yMax: 1 };
        const yScale = d3
          .scaleLinear()
          .domain([yDomain.yMin, yDomain.yMax])
          .range([panelHeight, 0]);
        transformedYScales[pair.key] = chartTransform.rescaleY(yScale);
        pairIndexMap[pair.key] = index;
        const xDomain = perPairAutoRanges[pair.key] || { xMin: 0, xMax: 1 };
        const xScalePair = d3
          .scaleLinear()
          .domain([xDomain.xMin, xDomain.xMax])
          .range([0, plotWidth]);
        transformedXScalesPerPair[pair.key] =
          chartTransform.rescaleX(xScalePair);
      });
    } else if (useDualYAxis) {
      const yVar1 = selectedYVars[0];
      const yVar2 = selectedYVars[1];
      const pointsForY1 = allPoints.filter((p) =>
        p.pairKey.endsWith(`__${yVar1}`),
      );
      const pointsForY2 = allPoints.filter((p) =>
        p.pairKey.endsWith(`__${yVar2}`),
      );
      const y1Min = d3.min(pointsForY1, (d) => d.y) || 0;
      const y1Max = d3.max(pointsForY1, (d) => d.y) || 1;
      const y2Min = d3.min(pointsForY2, (d) => d.y) || 0;
      const y2Max = d3.max(pointsForY2, (d) => d.y) || 1;
      const yScaleLeft = d3
        .scaleLinear()
        .domain([y1Min, y1Max])
        .range([plotHeight, 0]);
      const yScaleRight = d3
        .scaleLinear()
        .domain([y2Min, y2Max])
        .range([plotHeight, 0]);
      transformedYScales.left = chartTransform.rescaleY(yScaleLeft);
      transformedYScales.right = chartTransform.rescaleY(yScaleRight);
    } else {
      const yScale = d3
        .scaleLinear()
        .domain([yMin, yMax])
        .range([plotHeight, 0]);
      transformedYScales.single = chartTransform.rescaleY(yScale);
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(margin.left, margin.top);
    ctx.beginPath();
    if (useStackedPanels) {
      // clip to total plot height
      const totalPlotHeight =
        panelHeight * activePairObjects.length +
        PANEL_GAP * (activePairObjects.length - 1);
      ctx.rect(0, 0, plotWidth, totalPlotHeight);
    } else {
      ctx.rect(0, 0, plotWidth, plotHeight);
    }
    ctx.clip();

    const drawCanvasPoint = (x, y, color, size, opacity) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, size, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.globalAlpha = opacity;
      ctx.fill();
      ctx.lineWidth = Math.max(1.25, size * 0.3);
      ctx.strokeStyle = "#FFFFFF";
      ctx.stroke();
      ctx.restore();
    };

    const pointsToDraw =
      scaleMode === "perPair" && currentPairKey
        ? currentPairPoints.filter((pt) =>
            visibleDatasetNames.includes(pt.dataset),
          )
        : allPoints.filter(
            (pt) =>
              activePairs.includes(pt.pairKey) &&
              visibleDatasetNames.includes(pt.dataset),
          );
    const nPoints = pointsToDraw.length;
    const perfPointSize =
      nPoints > 1200
        ? Math.max(2, Math.min(chartSettings.pointSize, 6))
        : chartSettings.pointSize;
    const perfOpacity =
      nPoints > 1200 ? chartSettings.opacity : chartSettings.opacity;

    for (let i = 0; i < pointsToDraw.length; i++) {
      const d = pointsToDraw[i];
      let xPos;
      if (useStackedPanels) {
        const tx = transformedXScalesPerPair[d.pairKey];
        if (!tx) continue;
        xPos = tx(d.x);
      } else {
        xPos = transformedXScale(d.x);
      }
      let yPos;
      if (useDualYAxis) {
        const yVar = d.pairKey.split("__")[1];
        const isY1 = yVar === selectedYVars[0];
        let yScale = isY1 ? transformedYScales.left : transformedYScales.right;
        if (!yScale) {
          yScale = transformedYScales.single;
        }
        if (!yScale) continue;
        yPos = yScale(d.y);
      } else if (useStackedPanels) {
        const pairIndex = pairIndexMap[d.pairKey];
        const yScale = transformedYScales[d.pairKey];
        if (pairIndex == null || !yScale) continue;
        yPos = yScale(d.y) + pairIndex * (panelHeight + PANEL_GAP);
      } else {
        const yScale = transformedYScales.single;
        if (!yScale) continue;
        yPos = yScale(d.y);
      }
      if (
        xPos >= -50 &&
        xPos <= plotWidth + 50 &&
        yPos >= -50 &&
        yPos <= plotHeight + 50
      ) {
        const fillColor = getPointColor(d.pairKey, d.dataset);
        const offset = getSeriesVisualOffset(d.pairKey, d.dataset);

        drawCanvasPoint(
          xPos + offset.dx,
          yPos + offset.dy,
          fillColor,
          perfPointSize,
          perfOpacity,
        );
      }
    }
    ctx.restore();
  }, [
    allPoints,
    activePairs,
    allPairs,
    currentPairPoints,
    chartSettings.pointSize,
    chartSettings.opacity,
    datasetView,
    getEffectiveRanges,
    getPointColor,
    getSeriesVisualOffset,
    currentTransform,
    pairColorMap,
    perPairAutoRanges,
    scaleMode,
    currentPairKey,
    selectedYVars,
    chartHeight,
    chartWidth,
    getChartMargins,
  ]);

  useEffect(() => {
    updateCanvasPoints();
  }, [updateCanvasPoints]);

  const gridIndexRef = useRef(null);
  const gridCellSize = 24;

  useEffect(() => {
    if (!containerRef.current) return;
    const width = chartWidth || containerRef.current.clientWidth || 700;
    const height = containerRef.current.clientHeight || chartHeight;
    const margin = getChartMargins(width);
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const { xMin, xMax, yMin, yMax } = getEffectiveRanges();
    const xScale = d3.scaleLinear().domain([xMin, xMax]).range([0, plotWidth]);
    const yScale = d3.scaleLinear().domain([yMin, yMax]).range([plotHeight, 0]);
    const chartTransform = zoomRectRef.current
      ? d3.zoomTransform(zoomRectRef.current)
      : d3.zoomIdentity;
    const transformedXScale = chartTransform.rescaleX(xScale);
    const transformedYScale = chartTransform.rescaleY(yScale);
    const nCols = Math.ceil(plotWidth / gridCellSize);
    const nRows = Math.ceil(plotHeight / gridCellSize);
    const grid = Array.from({ length: nCols * nRows }, () => []);
    const pointsToIndex =
      scaleMode === "perPair" && currentPairKey
        ? currentPairPoints.filter((pt) =>
            visibleDatasetNames.includes(pt.dataset),
          )
        : allPoints.filter((pt) => visibleDatasetNames.includes(pt.dataset));
    for (let i = 0; i < pointsToIndex.length; i++) {
      const d = pointsToIndex[i];
      const px = transformedXScale(d.x);
      const py = transformedYScale(d.y);
      const col = Math.floor(px / gridCellSize);
      const row = Math.floor(py / gridCellSize);
      if (col >= 0 && col < nCols && row >= 0 && row < nRows) {
        grid[row * nCols + col].push({ ...d, px, py });
      }
    }
    gridIndexRef.current = { grid, nCols, nRows, cellSize: gridCellSize };
  }, [
    allPoints,
    currentPairPoints,
    getEffectiveRanges,
    currentTransform,
    scaleMode,
    currentPairKey,
    chartHeight,
    chartWidth,
    getChartMargins,
  ]);

  const handleCanvasMouseMove = useCallback(
    (e) => {
      if (!canvasRef.current || !containerRef.current || !gridIndexRef.current)
        return;
      const margin = getChartMargins(
        chartWidth || containerRef.current.clientWidth || 700,
      );
      const mouseX = e.nativeEvent.offsetX - margin.left;
      const mouseY = e.nativeEvent.offsetY - margin.top;
      const { grid, nCols, nRows, cellSize } = gridIndexRef.current;
      const col = Math.floor(mouseX / cellSize);
      const row = Math.floor(mouseY / cellSize);
      let candidates = [];
      for (let dRow = -1; dRow <= 1; dRow++) {
        for (let dCol = -1; dCol <= 1; dCol++) {
          const nCol = col + dCol;
          const nRow = row + dRow;
          if (nCol >= 0 && nCol < nCols && nRow >= 0 && nRow < nRows) {
            candidates = candidates.concat(grid[nRow * nCols + nCol]);
          }
        }
      }
      const pointsToDraw =
        scaleMode === "perPair" && currentPairKey
          ? currentPairPoints.filter((pt) =>
              visibleDatasetNames.includes(pt.dataset),
            )
          : allPoints.filter((pt) => visibleDatasetNames.includes(pt.dataset));
      const perfPointSize =
        pointsToDraw.length > 2000
          ? Math.max(2, chartSettings.pointSize * 0.6)
          : chartSettings.pointSize;
      let minDist = Infinity,
        closest = null;
      for (let i = 0; i < candidates.length; i++) {
        const d = candidates[i];
        const dist = Math.hypot(d.px - mouseX, d.py - mouseY);
        if (dist < perfPointSize + 3 && dist < minDist) {
          minDist = dist;
          closest = d;
        }
      }
      if (closest) {
        setTooltip({
          visible: true,
          x: e.nativeEvent.offsetX,
          y: e.nativeEvent.offsetY,
          data: closest,
        });
      } else {
        setTooltip({ visible: false, x: 0, y: 0, data: null });
      }
    },
    [
      allPoints,
      currentPairPoints,
      chartSettings.pointSize,
      scaleMode,
      currentPairKey,
      chartWidth,
      getChartMargins,
    ],
  );

  const handleCanvasMouseOut = useCallback(() => {
    setTooltip({ visible: false, x: 0, y: 0, data: null });
  }, []);

  const downloadChartAsPNG = () => {
    if (!svgRef.current) return;
    const svgElement = svgRef.current;
    const svgRect = svgElement.getBoundingClientRect();
    const scaleFactor = 2;
    const footerHeight = 40;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = svgRect.width * scaleFactor;
    canvas.height = (svgRect.height + footerHeight) * scaleFactor;

    const convertImageToDataURL = (imgSrc) =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const c = document.createElement("canvas");
          const cx = c.getContext("2d");
          c.width = img.width;
          c.height = img.height;
          cx.drawImage(img, 0, 0);
          resolve(c.toDataURL("image/png"));
        };
        img.onerror = () => resolve(null);
        img.src = imgSrc;
      });

    convertImageToDataURL(logo).then((logoDataURL) => {
      const svgClone = svgElement.cloneNode(true);
      const svgData = new XMLSerializer().serializeToString(svgClone);
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(
          img,
          0,
          0,
          svgRect.width * scaleFactor,
          svgRect.height * scaleFactor,
        );
        if (canvasRef.current) {
          ctx.drawImage(
            canvasRef.current,
            0,
            0,
            svgRect.width * scaleFactor,
            svgRect.height * scaleFactor,
          );
        }
        const footerY = svgRect.height * scaleFactor;
        ctx.strokeStyle = "#E2E8F0";
        ctx.beginPath();
        ctx.moveTo(0, footerY);
        ctx.lineTo(canvas.width, footerY);
        ctx.stroke();
        const download = (logoImage) => {
          if (logoImage) {
            ctx.drawImage(
              logoImage,
              12 * scaleFactor,
              footerY + 8 * scaleFactor,
              24 * scaleFactor,
              24 * scaleFactor,
            );
          }
          ctx.fillStyle = "#666";
          ctx.font = `${10 * scaleFactor}px Arial`;
          ctx.textAlign = "left";
          ctx.fillText(
            "Powered by",
            44 * scaleFactor,
            footerY + 17 * scaleFactor,
          );
          ctx.fillStyle = "#1976d2";
          ctx.font = `bold ${11 * scaleFactor}px Arial`;
          ctx.fillText(
            "Abhitech's AbhiStat",
            44 * scaleFactor,
            footerY + 30 * scaleFactor,
          );
          const link = document.createElement("a");
          link.download = `${generateFileName("MultiVariateScatterPlot")}.png`;
          link.href = canvas.toDataURL("image/png");
          link.click();
        };

        if (!logoDataURL) {
          download(null);
          return;
        }
        const logoImage = new Image();
        logoImage.onload = () => download(logoImage);
        logoImage.onerror = () => download(null);
        logoImage.src = logoDataURL;
      };
      img.onerror = () => {
        console.error("Could not render the multivariate chart for download.");
      };
      img.src =
        "data:image/svg+xml;base64," +
        btoa(unescape(encodeURIComponent(svgData)));
    });
  };

  const exportPage = async (format) => {
    setExportMenuAnchor(null);
    if (!pageRef.current) return;
    const origSummary = showSummaryCards;
    const origInsights = showInsights;
    setIsExportingPage(true);
    setExportPageError("");
    setShowSummaryCards(true);
    setShowInsights(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 400));
      const element = pageRef.current;
      const canvas = await html2canvas(element, {
        useCORS: true,
        backgroundColor: "#fff",
        scale: 2,
        logging: false,
        windowWidth: element.scrollWidth,
        windowHeight: element.scrollHeight,
      });
      await downloadCanvas(
        canvas,
        `${generateFileName("MultiVariateScatterPlot_Page")}.${format}`,
        format,
      );
    } catch (error) {
      console.error(`Could not export page as ${format.toUpperCase()}:`, error);
      setExportPageError(
        `Could not export as ${format.toUpperCase()}. Please try again.`,
      );
    } finally {
      setShowSummaryCards(origSummary);
      setShowInsights(origInsights);
      setIsExportingPage(false);
    }
  };

  const getDefaultDatasetColors = useCallback(() => {
    const next = {};
    allDatasets.forEach((dataset, index) => {
      next[dataset.name] =
        datasetColors[dataset.name] ||
        BASE_COLORS[(index + 6) % BASE_COLORS.length] ||
        BASE_COLORS[index % BASE_COLORS.length];
    });
    return next;
  }, [allDatasets, datasetColors]);

  const openSettingsModal = () => {
    setDraftSettings({
      ...chartSettings,
      showLines,
      showArea,
      areaOpacity,
      lineWidth,
      datasetColors: getDefaultDatasetColors(),
      pairColors: { ...pairColors },
      pairDatasetColors: { ...pairDatasetColors },
      visibleDatasetNames: [...visibleDatasetNames],
      datasetLabels: { ...datasetLabels },
    });
    setSettingsModalOpen(true);
  };

  const handleSettingsModalClose = () => {
    setSettingsModalOpen(false);
    setDraftSettings(null);
  };

  const handleSettingsSave = () => {
    if (!draftSettings) return;
    const {
      datasetColors: nextDatasetColors,
      pairColors: nextPairColors,
      pairDatasetColors: nextPairDatasetColors,
      showLines: nextShowLines,
      showArea: nextShowArea,
      areaOpacity: nextAreaOpacity,
      lineWidth: nextLineWidth,
      visibleDatasetNames: nextVisibleDatasetNames,
      datasetLabels: nextDatasetLabels,
      ...nextChartSettings
    } = draftSettings;

    setChartSettings(nextChartSettings);
    setShowLines(!!nextShowLines);
    setShowArea(!!nextShowArea);
    setAreaOpacity(nextAreaOpacity ?? 0.15);
    setLineWidth(nextLineWidth ?? 2);
    if (nextDatasetColors) setDatasetColors({ ...nextDatasetColors });
    if (nextPairColors) setPairColors({ ...nextPairColors });
    if (nextPairDatasetColors)
      setPairDatasetColors({ ...nextPairDatasetColors });
    if (nextVisibleDatasetNames)
      setVisibleDatasetNames(nextVisibleDatasetNames);
    if (nextDatasetLabels) setDatasetLabels(nextDatasetLabels);
    setSettingsModalOpen(false);
    setDraftSettings(null);
  };

  const resetSettings = () => {
    const nextColors = {};
    allDatasets.forEach((dataset, index) => {
      nextColors[dataset.name] =
        BASE_COLORS[(index + 6) % BASE_COLORS.length] ||
        BASE_COLORS[index % BASE_COLORS.length];
    });
    const defaultLabels = {};
    allDatasets.forEach((dataset) => {
      defaultLabels[dataset.name] = dataset.name;
    });

    setDraftSettings({
      pointSize: 8,
      opacity: 0.7,
      showGrid: true,
      showTrendLines: true,
      trendLineMode: "average",
      showOutliers: false,
      showCorrelation: false,
      withProductColorOverride: {},
      withoutProductColorOverride: {},
      showLines: false,
      showArea: false,
      areaOpacity: 0.15,
      lineWidth: 2,
      datasetColors: nextColors,
      pairColors: {},
      pairDatasetColors: {},
      visibleDatasetNames: allDatasets.map((d) => d.name),
      datasetLabels: defaultLabels,
    });
  };

  const SummaryCards = () => (
    <Card sx={{ mb: 3, borderRadius: 2, boxShadow: 2 }}>
      <Box
        sx={{
          p: 2,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: showSummaryCards ? "1px solid" : "none",
          borderColor: "divider",
          "&:hover": { bgcolor: "action.hover" },
        }}
        onClick={() => setShowSummaryCards(!showSummaryCards)}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <AnalyticsIcon color="primary" />
          <Typography
            variant="h6"
            sx={{ fontWeight: 500, color: "primary.main" }}
          >
            Data Summary
          </Typography>
        </Box>
        <IconButton
          size="small"
          sx={{
            transform: showSummaryCards ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.3s ease",
          }}
        >
          <ExpandMoreIcon />
        </IconButton>
      </Box>
      <Collapse in={showSummaryCards} timeout={300} easing="ease-in-out">
        <CardContent sx={{ p: 3 }}>
          <Grid container spacing={2}>
            {(() => {
              const datasetCountsSummary = Object.entries(
                visibleAnalysisPoints.reduce((acc, pt) => {
                  acc[pt.dataset] = (acc[pt.dataset] || 0) + 1;
                  return acc;
                }, {}),
              )
                .map(
                  ([name, count]) => `${datasetLabels[name] || name}: ${count}`,
                )
                .join(" | ");
              return [
                {
                  label: "Total Points",
                  value: visibleAnalysisPoints.length,
                  sub: datasetCountsSummary || "No data",
                  gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                  icon: <AnalyticsIcon sx={{ mr: 1, fontSize: 20 }} />,
                },
                {
                  label: "Active Pairs",
                  value: activePairs.length,
                  sub: `out of ${allPairs.length} total pairs`,
                  gradient: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
                  icon: <TrendingUpIcon sx={{ mr: 1, fontSize: 20 }} />,
                },
                {
                  label: "X Variables",
                  value: selectedXVars.length,
                  sub: "selected for analysis",
                  gradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
                  icon: <BarChartIcon sx={{ mr: 1, fontSize: 20 }} />,
                },
                {
                  label: "Y Variables",
                  value: selectedYVars.length,
                  sub: "selected for analysis",
                  gradient: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
                  icon: <InfoIcon sx={{ mr: 1, fontSize: 20 }} />,
                },
              ];
            })().map(({ label, value, sub, gradient, icon }) => (
              <Grid item xs={12} sm={6} md={3} key={label}>
                <Card
                  sx={{ height: "100%", background: gradient, color: "white" }}
                >
                  <CardContent sx={{ p: 2 }}>
                    <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                      {icon}
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        {label}
                      </Typography>
                    </Box>
                    <Typography variant="h4" sx={{ fontWeight: "bold", mb: 1 }}>
                      {value}
                    </Typography>
                    <Typography variant="caption" sx={{ opacity: 0.8 }}>
                      {sub}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Collapse>
    </Card>
  );

  const InsightsPanel = () => {
    const insightsData =
      scaleMode === "perPair" && currentPairKey
        ? combinedInsights && {
            correlations: {
              [currentPairKey]: combinedInsights.correlations?.[currentPairKey],
            },
            regressions: {
              [currentPairKey]: combinedInsights.regressions?.[currentPairKey],
            },
            outliers: {
              [currentPairKey]:
                combinedInsights.outliers?.[currentPairKey] || [],
            },
          }
        : combinedInsights;

    const pairsToShow =
      scaleMode === "perPair" && currentPairKey
        ? allPairs.filter((p) => p.key === currentPairKey)
        : allPairs;

    return (
      <Card
        sx={{
          mb: 3,
          borderRadius: 2,
          boxShadow: 2,
          border: "1px solid",
          borderColor: "primary.light",
        }}
      >
        <Box
          sx={{
            p: 2,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: showInsights ? "1px solid" : "none",
            borderColor: "divider",
            "&:hover": { bgcolor: "action.hover" },
          }}
          onClick={() => setShowInsights(!showInsights)}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <AnalyticsIcon color="primary" />
            <Typography
              variant="h6"
              sx={{ fontWeight: 500, color: "primary.main" }}
            >
              Analysis Insights
            </Typography>
          </Box>
          <IconButton
            size="small"
            sx={{
              transform: showInsights ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.3s ease",
            }}
          >
            <ExpandMoreIcon />
          </IconButton>
        </Box>
        <Collapse in={showInsights} timeout={300} easing="ease-in-out">
          <CardContent sx={{ p: 3 }}>
            <Grid container spacing={3}>
              {pairsToShow.map((pair) => {
                const correlation = insightsData?.correlations?.[pair.key];
                const regression = insightsData?.regressions?.[pair.key];
                const outlierList = insightsData?.outliers?.[pair.key] || [];
                const colors = pairColorMap[pair.key];
                return (
                  <Grid
                    item
                    xs={12}
                    md={scaleMode === "perPair" ? 12 : 6}
                    key={pair.key}
                  >
                    <Card
                      sx={{
                        p: 2,
                        bgcolor: "grey.50",
                        borderRadius: 2,
                        borderLeft: `4px solid ${colors?.base || "#ccc"}`,
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          gap: 0.5,
                          mb: 1,
                          alignItems: "center",
                        }}
                      >
                        {allDatasets
                          .filter((ds) => visibleDatasetNames.includes(ds.name))
                          .map((ds, idx) => (
                            <Box
                              key={ds.name}
                              sx={{
                                width: 12,
                                height: 12,
                                borderRadius: "50%",
                                bgcolor:
                                  datasetColors[ds.name] ||
                                  BASE_COLORS[idx % BASE_COLORS.length],
                                border: `2px solid ${darkenColor(datasetColors[ds.name] || BASE_COLORS[idx % BASE_COLORS.length], 0.25)}`,
                              }}
                            />
                          ))}
                        <Typography
                          variant="subtitle2"
                          sx={{ fontWeight: 600, color: "text.primary", ml: 1 }}
                        >
                          {pair.x} vs {pair.y}
                        </Typography>
                      </Box>
                      <List dense>
                        <ListItem>
                          <ListItemIcon>
                            <TrendingUpIcon sx={{ color: colors?.base }} />
                          </ListItemIcon>
                          <ListItemText
                            primary="Correlation"
                            secondary={
                              correlation != null
                                ? correlation.toFixed(4)
                                : "N/A"
                            }
                          />
                        </ListItem>
                        <ListItem>
                          <ListItemIcon>
                            <BarChartIcon sx={{ color: colors?.base }} />
                          </ListItemIcon>
                          <ListItemText
                            primary="Regression"
                            secondary={regression ? regression.equation : "N/A"}
                          />
                        </ListItem>
                        {outlierList.length > 0 && (
                          <ListItem>
                            <ListItemIcon>
                              <InfoIcon color="warning" />
                            </ListItemIcon>
                            <ListItemText
                              primary="Outliers"
                              secondary={`${outlierList.length} outliers detected`}
                            />
                          </ListItem>
                        )}
                      </List>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          </CardContent>
        </Collapse>
      </Card>
    );
  };

  const combinedInsights = useMemo(() => {
    const allData = visibleAnalysisPoints;
    if (allData.length === 0) return null;
    const correlations = {};
    const regressions = {};
    const outliers = {};
    for (const pair of allPairs) {
      const pairPoints = allData.filter((p) => p.pairKey === pair.key);
      if (pairPoints.length >= 2) {
        const n = pairPoints.length;
        const sumX = pairPoints.reduce((s, p) => s + p.x, 0);
        const sumY = pairPoints.reduce((s, p) => s + p.y, 0);
        const sumXY = pairPoints.reduce((s, p) => s + p.x * p.y, 0);
        const sumX2 = pairPoints.reduce((s, p) => s + p.x * p.x, 0);
        const sumY2 = pairPoints.reduce((s, p) => s + p.y * p.y, 0);
        const numerator = n * sumXY - sumX * sumY;
        const denominator = Math.sqrt(
          (n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY),
        );
        correlations[pair.key] =
          denominator === 0 ? 0 : numerator / denominator;
        const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
        const intercept = (sumY - slope * sumX) / n;
        regressions[pair.key] = {
          slope,
          intercept,
          rSquared: Math.pow(correlations[pair.key], 2),
          equation: `y = ${slope.toFixed(3)}x + ${intercept.toFixed(3)}`,
        };
        const xValues = pairPoints.map((p) => p.x);
        const yValues = pairPoints.map((p) => p.y);
        const xQ1 = d3.quantile(xValues, 0.25);
        const xQ3 = d3.quantile(xValues, 0.75);
        const xIQR = xQ3 - xQ1;
        const yQ1 = d3.quantile(yValues, 0.25);
        const yQ3 = d3.quantile(yValues, 0.75);
        const yIQR = yQ3 - yQ1;
        outliers[pair.key] = pairPoints.filter(
          (p) =>
            p.x < xQ1 - 1.5 * xIQR ||
            p.x > xQ3 + 1.5 * xIQR ||
            p.y < yQ1 - 1.5 * yIQR ||
            p.y > yQ3 + 1.5 * yIQR,
        );
      }
    }
    return { correlations, regressions, outliers };
  }, [visibleAnalysisPoints, allPairs]);

  const renderSettingsModal = () => {
    const featureSections = [
      <Box key="chart-features">
        <Typography variant="h6" sx={{ mb: 3, fontWeight: 600, color: "#333" }}>
          Chart Features
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <FormControlLabel
              control={
                <Switch
                  checked={!!draftSettings?.showGrid}
                  onChange={(e) =>
                    setDraftSettings((ds) => ({
                      ...ds,
                      showGrid: e.target.checked,
                    }))
                  }
                />
              }
              label="Show Grid"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControlLabel
              control={
                <Switch
                  checked={!!draftSettings?.showTrendLines}
                  onChange={(e) =>
                    setDraftSettings((ds) => ({
                      ...ds,
                      showTrendLines: e.target.checked,
                    }))
                  }
                />
              }
              label="Show Trend Lines"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomSlider
              value={draftSettings?.pointSize ?? 8}
              onChange={(value) =>
                setDraftSettings((ds) => ({ ...ds, pointSize: value }))
              }
              min={0}
              max={16}
              step={1}
              label="Point Size"
              formatValue={(val) => `${val}px`}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomSlider
              value={draftSettings?.opacity ?? 0}
              onChange={(value) =>
                setDraftSettings((ds) => ({ ...ds, opacity: value }))
              }
              min={0}
              max={1}
              step={0.1}
              label="Opacity"
              formatValue={(val) => `${Math.round(val * 100)}%`}
            />
          </Grid>
        </Grid>
      </Box>,
      <Box key="line-area-features" sx={{ mt: 3 }}>
        <Typography variant="h6" sx={{ mb: 3, fontWeight: 600, color: "#333" }}>
          Line & Area Settings
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <FormControlLabel
              control={
                <Switch
                  checked={!!draftSettings?.showLines}
                  onChange={(e) =>
                    setDraftSettings((ds) => ({
                      ...ds,
                      showLines: e.target.checked,
                    }))
                  }
                />
              }
              label="Show Connecting Lines"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={!!draftSettings?.showArea}
                  onChange={(e) =>
                    setDraftSettings((ds) => ({
                      ...ds,
                      showArea: e.target.checked,
                    }))
                  }
                />
              }
              label="Show Area Under Lines"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomSlider
              value={draftSettings?.lineWidth ?? 2}
              onChange={(value) =>
                setDraftSettings((ds) => ({ ...ds, lineWidth: value }))
              }
              min={1}
              max={5}
              step={0.5}
              label="Line Width"
              formatValue={(val) => `${val}px`}
            />
            <CustomSlider
              value={draftSettings?.areaOpacity ?? 0.15}
              onChange={(value) =>
                setDraftSettings((ds) => ({ ...ds, areaOpacity: value }))
              }
              min={0.1}
              max={0.7}
              step={0.05}
              label="Area Transparency"
              formatValue={(val) => `${Math.round(val * 100)}%`}
            />
          </Grid>
        </Grid>
      </Box>,
      <Box key="trend-line-mode" sx={{ mt: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, color: "#333" }}>
          Trend Line Type
        </Typography>
        <ToggleButtonGroup
          value={draftSettings?.trendLineMode || "average"}
          exclusive
          onChange={(e, v) =>
            v && setDraftSettings((ds) => ({ ...ds, trendLineMode: v }))
          }
          size="small"
        >
          <ToggleButton value="average" sx={{ textTransform: "none" }}>
            Average-Based Trend Line
          </ToggleButton>
          <ToggleButton value="curve" sx={{ textTransform: "none" }}>
            Curve-Fit Trend Line
          </ToggleButton>
        </ToggleButtonGroup>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: "block", mt: 1 }}
        >
          Average-Based draws a straight best-fit line. Curve-Fit follows the
          actual shape of the data using a smoothed line.
        </Typography>
      </Box>,
      <Box key="dataset-legend" sx={{ mt: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, color: "#333" }}>
          Dataset Visibility & Labels
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: "block", mb: 2 }}
        >
          Toggle visibility and rename datasets as they appear in the legend.
        </Typography>
        {allDatasets.map((dataset) => {
          const isVisible =
            draftSettings?.visibleDatasetNames?.includes(dataset.name) ?? true;
          return (
            <Box
              key={dataset.name}
              sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1.5 }}
            >
              <Checkbox
                checked={isVisible}
                onChange={(e) => {
                  const isChecked = e.target.checked;
                  setDraftSettings((ds) => {
                    const currentVisible =
                      ds?.visibleDatasetNames || allDatasets.map((d) => d.name);
                    const newVisible = isChecked
                      ? [...currentVisible, dataset.name]
                      : currentVisible.filter((n) => n !== dataset.name);
                    return { ...ds, visibleDatasetNames: newVisible };
                  });
                }}
                size="small"
              />
              <Box
                sx={{ display: "flex", alignItems: "center", gap: 1, flex: 1 }}
              >
                <Box
                  sx={{
                    width: 16,
                    height: 16,
                    borderRadius: "50%",
                    bgcolor:
                      draftSettings?.datasetColors?.[dataset.name] ||
                      datasetColors[dataset.name] ||
                      BASE_COLORS[
                        allDatasets.indexOf(dataset) % BASE_COLORS.length
                      ],
                  }}
                />
                <DebouncedTextField
                  size="small"
                  value={
                    draftSettings?.datasetLabels?.[dataset.name] ??
                    datasetLabels[dataset.name] ??
                    dataset.name
                  }
                  onChange={(e) =>
                    setDraftSettings((ds) => ({
                      ...ds,
                      datasetLabels: {
                        ...ds?.datasetLabels,
                        [dataset.name]: e.target.value,
                      },
                    }))
                  }
                  sx={{
                    flex: 1,
                    "& .MuiInputBase-input": { fontSize: "0.85rem" },
                  }}
                  placeholder="Rename dataset"
                />
              </Box>
            </Box>
          );
        })}
      </Box>,
      <Box key="annotations" sx={{ mt: 3 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            mb: 2,
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 600, color: "#333" }}>
            Text Annotations
          </Typography>
          <Button
            variant="contained"
            size="small"
            onClick={addAnnotation}
            sx={{ textTransform: "none" }}
          >
            + Add Text Box
          </Button>
        </Box>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: "block", mb: 2 }}
        >
          Add labels that appear on the chart. After closing settings, drag them
          anywhere on the plot.
        </Typography>
        {annotations.length === 0 && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ fontStyle: "italic" }}
          >
            No annotations yet. Click "+ Add Text Box" to add one.
          </Typography>
        )}
        {annotations.map((ann, index) => (
          <Box
            key={ann.id}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              mb: 1.5,
              p: 1.5,
              bgcolor: "#f5f5f5",
              borderRadius: 2,
              border: "1px solid #e0e0e0",
            }}
          >
            <Typography
              variant="body2"
              sx={{ fontWeight: 600, color: "#666", minWidth: 24 }}
            >
              #{index + 1}
            </Typography>
            <DebouncedTextField
              size="small"
              label="Label"
              value={ann.field}
              onChange={(e) =>
                updateAnnotation(ann.id, "field", e.target.value)
              }
              sx={{ width: 130 }}
            />
            <DebouncedTextField
              size="small"
              label="Text"
              value={ann.text}
              onChange={(e) => updateAnnotation(ann.id, "text", e.target.value)}
              sx={{ flex: 1 }}
            />
            <Button
              size="small"
              color="error"
              variant="outlined"
              onClick={() => removeAnnotation(ann.id)}
              sx={{ minWidth: 32, textTransform: "none" }}
            >
              ✕
            </Button>
          </Box>
        ))}
      </Box>,
    ];

    const datasetColorPairs = allDatasets.map((dataset, index) => ({
      key: `dataset-${dataset.name}`,
      label: `Dataset: ${datasetLabels[dataset.name] || dataset.name || `Sheet ${index + 1}`}`,
      value:
        draftSettings?.datasetColors?.[dataset.name] ||
        datasetColors[dataset.name] ||
        BASE_COLORS[(index + 6) % BASE_COLORS.length],
      onChange: (color) =>
        setDraftSettings((ds) => ({
          ...ds,
          datasetColors: {
            ...ds?.datasetColors,
            [dataset.name]: color,
          },
        })),
    }));

    const plotColorPairs = allPairs.map((pair, index) => ({
      key: `pair-${pair.key}`,
      label: `Plot: ${pair.x} vs ${pair.y}`,
      value:
        draftSettings?.pairColors?.[pair.key] ||
        pairColors[pair.key] ||
        pairColorMap[pair.key]?.base ||
        BASE_COLORS[index % BASE_COLORS.length],
      onChange: (color) =>
        setDraftSettings((ds) => ({
          ...ds,
          pairColors: {
            ...ds?.pairColors,
            [pair.key]: color,
          },
        })),
    }));

    const seriesColorPairs = allPairs.flatMap((pair, pairIndex) =>
      allDatasets.map((dataset, datasetIndex) => {
        const comboKey = `${pair.key}|||${dataset.name}`;
        return {
          key: `series-${comboKey}`,
          label: `${pair.x} vs ${pair.y} — ${datasetLabels[dataset.name] || dataset.name}`,
          value:
            draftSettings?.pairDatasetColors?.[comboKey] ||
            pairDatasetColors[comboKey] ||
            getPairDatasetColor(pair.key, dataset.name),
          onChange: (color) =>
            setDraftSettings((ds) => ({
              ...ds,
              pairDatasetColors: {
                ...ds?.pairDatasetColors,
                [comboKey]: color,
              },
            })),
        };
      }),
    );

    const hasSinglePair = allPairs.length === 1;
    const colorPairs = hasSinglePair
      ? datasetColorPairs
      : [...datasetColorPairs, ...plotColorPairs, ...seriesColorPairs];

    return (
      <ChartSettingsModal
        open={settingsModalOpen}
        onClose={handleSettingsModalClose}
        onApply={handleSettingsSave}
        onReset={resetSettings}
        settings={null}
        draftSettings={draftSettings}
        setDraftSettings={setDraftSettings}
        colorPairs={colorPairs}
        colorOptions={BASE_COLORS}
        featureSections={featureSections}
        colorSection={allDatasets.length > 0 || allPairs.length > 0}
        title="Chart Settings"
        description="Customize chart appearance, dataset colors, and colors for each selected X-Y plot"
        colorSectionTitle={
          hasSinglePair
            ? "Dataset Colors"
            : "Dataset, Pair & Individual Series Colors"
        }
        colorSectionDescription={
          hasSinglePair
            ? "The plot uses each dataset's color for its points and trend line."
            : undefined
        }
        colorCountLabel={hasSinglePair ? "dataset" : undefined}
        minHeight={600}
        maxWidth="lg"
        multiDatasetColors={false}
      />
    );
  };

  const hasData = allPoints && allPoints.length > 0;

  const currentPairLabel = currentPairKey
    ? currentPairKey.replace("__", " vs ")
    : "";

  const currentXRange =
    scaleMode === "perPair" && currentPairKey
      ? perPairRanges[currentPairKey]?.xRange
      : customXRange;
  const currentYRange =
    scaleMode === "perPair" && currentPairKey
      ? perPairRanges[currentPairKey]?.yRange
      : customYRange;
  const currentAutoXRanges =
    scaleMode === "perPair" && currentPairKey
      ? perPairAutoRanges[currentPairKey]
      : globalAutoRanges;
  const currentAutoYRanges =
    scaleMode === "perPair" && currentPairKey
      ? perPairAutoRanges[currentPairKey]
      : globalAutoRanges;

  const renderLegendBlock = () => {
    const activePairObjects = allPairs.filter((p) =>
      activePairs.includes(p.key),
    );
    const useStackedPanels =
      datasetView === "individual" && activePairObjects.length > 1;
    const datasetLegend = allDatasets.map((dataset) => ({
      key: `dataset-${dataset.name}`,
      name: dataset.name,
      label: datasetLabels[dataset.name] || dataset.name,
      color:
        datasetView === "individual" &&
        scaleMode === "perPair" &&
        currentPairKey &&
        !useStackedPanels
          ? getPairDatasetColor(currentPairKey, dataset.name)
          : getDatasetColor(dataset.name),
      visible: visibleDatasetNames.includes(dataset.name),
    }));

    const pairLegend = allPairs
      .filter((pair) => activePairs.includes(pair.key))
      .map((pair) => ({
        key: `pair-${pair.key}`,
        pairKey: pair.key,
        label: `${pair.x} vs ${pair.y}`,
        color: getPairBaseColor(pair.key),
        series: allDatasets
          .filter((dataset) => visibleDatasetNames.includes(dataset.name))
          .map((dataset) => ({
            key: `${pair.key}|||${dataset.name}`,
            dataset: dataset.name,
            label: datasetLabels[dataset.name] || dataset.name,
            color: getPairDatasetColor(pair.key, dataset.name),
          })),
      }));

    return (
      <Box
        sx={{
          position: "static",
          pointerEvents: "auto",
          width: "100%",
          maxWidth: "none",
          p: 1.25,
          bgcolor: "#F8FAFC",
          borderRadius: 2,
          border: "1px solid #E2E8F0",
          boxShadow: "none",
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr)",
          gridTemplateAreas:
            pairLegend.length > 0
              ? '"title" "pairs" "datasets"'
              : '"title" "datasets"',
          gap: 1,
        }}
      >
        <Typography
          variant="subtitle2"
          sx={{
            fontWeight: 700,
            color: "#0F172A",
            fontSize: "0.75rem",
            gridArea: "title",
          }}
        >
          Legend
          <Typography
            component="span"
            variant="caption"
            sx={{ color: "#475569", fontWeight: 400, ml: 1 }}
          >
            (click a dataset name to edit)
          </Typography>
        </Typography>
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 1,
            gridArea: "datasets",
          }}
        >
          {datasetLegend.map((item) => (
            <Box
              key={item.key}
              sx={{ display: "flex", alignItems: "center", gap: 0.75 }}
            >
              <Checkbox
                size="small"
                checked={item.visible}
                onChange={() => {
                  setVisibleDatasetNames((prev) =>
                    item.visible
                      ? prev.filter((n) => n !== item.name)
                      : [...prev, item.name],
                  );
                }}
                sx={{
                  p: 0.5,
                  color: "#475569",
                  "&.Mui-checked": { color: "#6366F1" },
                }}
              />
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 0.75,
                  bgcolor: "rgba(255, 255, 255, 0.9)",
                  px: 1.25,
                  py: 0.75,
                  borderRadius: 2.5,
                  border: "1px solid rgba(226, 232, 240, 0.8)",
                  boxShadow: "0 1px 3px rgba(0, 0, 0, 0.04)",
                  transition: "all 0.2s ease",
                  "&:hover": {
                    boxShadow: "0 2px 6px rgba(0, 0, 0, 0.08)",
                    borderColor: "#CBD5E1",
                  },
                }}
              >
                <Box
                  sx={{
                    width: 14,
                    height: 14,
                    borderRadius: "50%",
                    bgcolor: item.color,
                    flexShrink: 0,
                    border: `2px solid ${darkenColor(item.color, 0.25)}`,
                    boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
                  }}
                />
                {editingLegendDataset === item.name ? (
                  <DebouncedTextField
                    autoFocus
                    size="small"
                    value={item.label}
                    onChange={(event) =>
                      setDatasetLabels((prev) => ({
                        ...prev,
                        [item.name]: event.target.value,
                      }))
                    }
                    onBlur={() => setEditingLegendDataset(null)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === "Escape")
                        setEditingLegendDataset(null);
                    }}
                    inputProps={{
                      "aria-label": `Legend label for ${item.name}`,
                    }}
                    sx={{
                      width: 140,
                      "& .MuiInputBase-input": {
                        fontSize: 12.5,
                        fontWeight: 600,
                        py: 0.25,
                        color: "#0F172A",
                      },
                    }}
                  />
                ) : (
                  <Typography
                    component="button"
                    type="button"
                    variant="caption"
                    onClick={() => setEditingLegendDataset(item.name)}
                    sx={{
                      p: 0,
                      border: 0,
                      bgcolor: "transparent",
                      color: "#0F172A",
                      fontWeight: 600,
                      cursor: "text",
                      fontFamily: "inherit",
                      fontSize: "0.8rem",
                      "&:hover": { color: "#6366F1" },
                    }}
                  >
                    {item.label}
                  </Typography>
                )}
              </Box>
            </Box>
          ))}
        </Box>
        {pairLegend.length > 0 && (
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 1,
              gridArea: "pairs",
            }}
          >
            {pairLegend.map((item) => (
              <Box
                key={item.key}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  bgcolor: "rgba(255, 255, 255, 0.9)",
                  px: 1.5,
                  py: 0.875,
                  borderRadius: 2.5,
                  border: "1px solid rgba(226, 232, 240, 0.8)",
                  boxShadow: "0 1px 3px rgba(0, 0, 0, 0.04)",
                  transition: "all 0.2s ease",
                  "&:hover": {
                    boxShadow: "0 2px 6px rgba(0, 0, 0, 0.08)",
                    borderColor: "#CBD5E1",
                  },
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                  {item.series.map((series) => (
                    <MuiTooltip
                      key={series.key}
                      title={`${item.label} — ${series.label}`}
                    >
                      <Box
                        sx={{
                          width: 14,
                          height: 14,
                          borderRadius: "50%",
                          bgcolor: series.color,
                          flexShrink: 0,
                          border: `2px solid ${darkenColor(series.color, 0.25)}`,
                          boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
                        }}
                      />
                    </MuiTooltip>
                  ))}
                </Box>
                <Typography
                  variant="caption"
                  sx={{ color: "#0F172A", fontWeight: 700, fontSize: "0.8rem" }}
                >
                  {item.label}
                </Typography>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    );
  };

  if (chartOnly) {
    return (
      <Box sx={{ width: "100%", minHeight: 340 }}>
        <Box
          data-html2canvas-ignore="true"
          sx={{
            display: "flex",
            justifyContent: "flex-end",
            mb: 1,
          }}
        >
          <ButtonGroup variant="outlined" size="small" aria-label="Plot zoom">
            <MuiTooltip title="Zoom In">
              <Button aria-label="Zoom in" onClick={zoomIn}>
                <ZoomInIcon fontSize="small" />
              </Button>
            </MuiTooltip>
            <MuiTooltip title="Zoom Out">
              <Button aria-label="Zoom out" onClick={zoomOut}>
                <ZoomOutIcon fontSize="small" />
              </Button>
            </MuiTooltip>
            <MuiTooltip title="Restore Zoom">
              <Button aria-label="Restore zoom" onClick={resetZoom}>
                <CenterFocusStrongIcon fontSize="small" />
              </Button>
            </MuiTooltip>
          </ButtonGroup>
        </Box>
        <Box
          data-ai-analysis-image="multivariate-scatter"
          sx={{ width: "100%", minHeight: 340 }}
        >
          <div
            ref={containerRef}
            className="abhitech-plot-area"
            style={{
              width: "100%",
              height: chartHeight,
              minHeight: 340,
              position: "relative",
              overflow: "hidden",
              borderRadius: 12,
              background: "#FFFFFF",
            }}
          >
            <svg
              ref={svgRef}
              style={{
                width: chartWidth || "100%",
                height: chartHeight,
                display: "block",
                position: "absolute",
                top: 0,
                left: 0,
              }}
            />
            <canvas
              ref={canvasRef}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: chartWidth || "100%",
                height: chartHeight,
                pointerEvents: "none",
              }}
            />
          </div>
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: 1.5,
              mt: 1,
            }}
          >
            {allDatasets.map((dataset) => (
              <Box
                key={dataset.name}
                sx={{ display: "flex", alignItems: "center", gap: 0.75 }}
              >
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    bgcolor: getDatasetColor(dataset.name),
                  }}
                />
                <Typography variant="caption" color="text.secondary">
                  {datasetLabels[dataset.name] || dataset.name}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        p: { xs: 1.5, sm: 2.5, md: 3 },
        maxWidth: "100%",
        overflow: "hidden",
        minHeight: "100%",
        bgcolor: "#F7F9FC",
        background:
          "linear-gradient(180deg, #F5F8FC 0%, #FAFBFD 36%, #FFFFFF 100%)",
        borderRadius: 3,
        display: "flex",
        flexDirection: "column",
      }}
    >
      {renderSettingsModal()}

      <Card
        elevation={0}
        sx={{
          order: 1,
          mb: 3,
          borderRadius: 3.5,
          border: "1px solid rgba(229, 234, 242, 0.8)",
          boxShadow: "0 2px 12px rgba(15, 23, 42, 0.06)",
          bgcolor: "#fff",
          "&:hover": {
            boxShadow: "0 4px 20px rgba(15, 23, 42, 0.08)",
            transition: "box-shadow 0.2s ease",
          },
        }}
      >
        <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Grid container spacing={{ xs: 3, md: 0 }}>
            <Grid
              item
              xs={12}
              md={3}
              sx={{
                pr: { md: 4 },
                borderRight: { md: "1px solid rgba(238, 241, 246, 0.8)" },
              }}
            >
              <Box sx={{ mb: 2 }}>
                <Typography
                  sx={{
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: "0.1em",
                    color: "#94A3B8",
                    mb: 0.5,
                  }}
                >
                  LAYOUT
                </Typography>
                <Typography
                  sx={{
                    fontSize: 17,
                    fontWeight: 700,
                    color: "#0F172A",
                    mb: 2,
                  }}
                >
                  View Mode
                </Typography>
              </Box>

              <ToggleButtonGroup
                value={datasetView}
                exclusive
                onChange={(_, v) => {
                  if (v) setDatasetView(v);
                }}
                sx={{
                  bgcolor: "rgba(241, 245, 249, 0.6)",
                  borderRadius: "12px",
                  p: 0.75,
                  gap: 0.75,
                  boxShadow: "inset 0 1px 3px rgba(0, 0, 0, 0.05)",
                  "& .MuiToggleButtonGroup-grouped": {
                    border: 0,
                    borderRadius: "10px !important",
                  },
                }}
              >
                <ToggleButton
                  value="combined"
                  sx={{
                    textTransform: "none",
                    fontWeight: 600,
                    fontSize: "0.875rem",
                    px: 2.5,
                    py: 1,
                    color: "#475569",
                    "&.Mui-selected": {
                      bgcolor: "#fff",
                      color: "#0F172A",
                      boxShadow: "0 2px 8px rgba(15, 23, 42, 0.12)",
                      fontWeight: 700,
                    },
                    "&.Mui-selected:hover": { bgcolor: "#fff" },
                    transition: "all 0.2s ease",
                  }}
                >
                  Combined
                </ToggleButton>
                <ToggleButton
                  value="individual"
                  sx={{
                    textTransform: "none",
                    fontWeight: 600,
                    fontSize: "0.875rem",
                    px: 2.5,
                    py: 1,
                    color: "#475569",
                    "&.Mui-selected": {
                      bgcolor: "#fff",
                      color: "#0F172A",
                      boxShadow: "0 2px 8px rgba(15, 23, 42, 0.12)",
                      fontWeight: 700,
                    },
                    "&.Mui-selected:hover": { bgcolor: "#fff" },
                    transition: "all 0.2s ease",
                  }}
                >
                  Individual
                </ToggleButton>
              </ToggleButtonGroup>

              <Typography
                variant="caption"
                sx={{
                  display: "block",
                  mt: 2,
                  color: "#475569",
                  lineHeight: 1.6,
                  maxWidth: 340,
                  fontSize: "0.8rem",
                }}
              >
                {datasetView === "combined"
                  ? "Overlay every selected pair and dataset in one analytical view."
                  : "Break each variable pair out into its own panel for closer inspection."}
              </Typography>
            </Grid>

            <Grid
              item
              xs={12}
              md={9}
              sx={{ pl: { md: 3 }, mt: { xs: 1, md: 0 } }}
            >
              <Box sx={{ mb: 2.5 }}>
                <Typography
                  sx={{
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: "0.1em",
                    color: "#94A3B8",
                    mb: 0.5,
                  }}
                >
                  AXIS CONFIGURATION
                </Typography>
                <Typography
                  sx={{
                    fontSize: 17,
                    fontWeight: 700,
                    color: "#0F172A",
                    mb: 2,
                  }}
                >
                  Variables
                </Typography>
              </Box>

              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6}>
                  <Typography
                    sx={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#334155",
                      mb: 1.25,
                    }}
                  >
                    X-Axis (Independent Variable)
                  </Typography>
                  <Autocomplete
                    multiple
                    options={availableColumns}
                    value={selectedXVars}
                    onChange={(_, v) => setSelectedXVars(v)}
                    renderInput={(params) => (
                      <DebouncedTextField
                        {...params}
                        placeholder="Select X-axis columns to compare"
                        variant="outlined"
                        size="small"
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            borderRadius: 2.5,
                            bgcolor: "rgba(248, 250, 252, 0.8)",
                            "&:hover": { bgcolor: "rgba(248, 250, 252, 1)" },
                            transition: "bgcolor 0.2s ease",
                          },
                        }}
                      />
                    )}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography
                    sx={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#334155",
                      mb: 1.25,
                    }}
                  >
                    Y-Axis (Dependent Variable)
                  </Typography>
                  <Autocomplete
                    multiple
                    options={availableColumns}
                    value={selectedYVars}
                    onChange={(_, v) => setSelectedYVars(v)}
                    renderInput={(params) => (
                      <DebouncedTextField
                        {...params}
                        placeholder="Select Y-axis columns to compare"
                        variant="outlined"
                        size="small"
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            borderRadius: 2.5,
                            bgcolor: "rgba(248, 250, 252, 0.8)",
                            "&:hover": { bgcolor: "rgba(248, 250, 252, 1)" },
                            transition: "bgcolor 0.2s ease",
                          },
                        }}
                      />
                    )}
                  />
                </Grid>
              </Grid>
            </Grid>
          </Grid>
          <Box sx={{ mt: 2.5, pt: 2, borderTop: "1px solid #E8EDF5" }}>
            <Grid container spacing={{ xs: 1.5, sm: 2 }} alignItems="center">
              <Grid item xs={12} md={1.5}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 0.75,
                    color: "#475569",
                  }}
                >
                  <FilterAltIcon sx={{ fontSize: 16 }} />
                  <Typography
                    sx={{
                      fontSize: 10,
                      fontWeight: 800,
                      letterSpacing: "0.08em",
                    }}
                  >
                    DATA FILTER
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={5} md={3}>
                <Autocomplete
                  options={availableColumnsForFilter}
                  value={filterColumn}
                  onChange={(e, v) => setFilterColumn(v || "")}
                  renderInput={(params) => (
                    <DebouncedTextField
                      {...params}
                      label="Filter Column"
                      variant="outlined"
                      size="small"
                      sx={{
                        "& .MuiOutlinedInput-root": {
                          borderRadius: 2,
                          bgcolor: "#F8FAFC",
                          "&:hover": { bgcolor: "#FFFFFF" },
                        },
                      }}
                    />
                  )}
                  disableClearable={false}
                />
              </Grid>
              <Grid item xs={6} sm={2.5} md={2.25}>
                <DebouncedTextField
                  type={columnIsDateTime ? "datetime-local" : "number"}
                  size="small"
                  label={columnIsDateTime ? "Min (datetime)" : "Min"}
                  value={filterMin}
                  onChange={(e) => setFilterMin(e.target.value)}
                  disabled={!filterColumn}
                  fullWidth
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      bgcolor: "#F8FAFC",
                    },
                  }}
                />
              </Grid>
              <Grid item xs={6} sm={2.5} md={2.25}>
                <DebouncedTextField
                  type={columnIsDateTime ? "datetime-local" : "number"}
                  size="small"
                  label={columnIsDateTime ? "Max (datetime)" : "Max"}
                  value={filterMax}
                  onChange={(e) => setFilterMax(e.target.value)}
                  disabled={!filterColumn}
                  fullWidth
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      bgcolor: "#F8FAFC",
                    },
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={2} md={1.5}>
                <Button
                  onClick={resetLocalFilter}
                  variant="outlined"
                  size="small"
                  fullWidth
                  sx={{
                    textTransform: "none",
                    fontWeight: 600,
                    borderRadius: 2,
                    minHeight: 40,
                    borderColor: "#E2E8F0",
                    color: "#475569",
                    "&:hover": { borderColor: "#CBD5E1", bgcolor: "#F8FAFC" },
                  }}
                >
                  Reset
                </Button>
              </Grid>
            </Grid>
          </Box>
        </CardContent>
      </Card>

      <Card
        elevation={0}
        sx={{
          order: 0,
          mb: 2,
          border: "1px solid #E2E8F0",
          borderRadius: 3,
          boxShadow: "0 2px 8px rgba(15, 23, 42, 0.05)",
          overflow: "hidden",
          position: "relative",
          bgcolor: "#FFFFFF",
        }}
      >
        <Box
          sx={{
            position: "absolute",
            inset: "0 0 auto",
            height: 3,
            background:
              "linear-gradient(90deg, #1D4ED8 0%, #7C3AED 55%, #1D4ED8 100%)",
          }}
        />
        <CardContent
          sx={{
            p: { xs: 1.75, md: 2 },
            "&:last-child": { pb: { xs: 1.75, md: 2 } },
            position: "relative",
          }}
        >
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: { xs: "flex-start", md: "center" },
              flexDirection: { xs: "column", md: "row" },
              gap: 1.5,
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                minWidth: 0,
              }}
            >
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  background:
                    "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
                  color: "#fff",
                  boxShadow: "0 3px 10px rgba(99, 102, 241, 0.22)",
                  flexShrink: 0,
                }}
              >
                <ScatterPlotIcon sx={{ fontSize: 23 }} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    flexWrap: "wrap",
                    columnGap: 1,
                    rowGap: 0.5,
                  }}
                >
                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 800,
                      color: "#0F172A",
                      letterSpacing: "-0.02em",
                      fontSize: { xs: "1.1rem", md: "1.25rem" },
                    }}
                  >
                    Multi-Variate Scatter Plot
                  </Typography>
                  {[
                    {
                      label: `${activePairs.length} active pair${activePairs.length === 1 ? "" : "s"}`,
                      bgcolor: "#EFF6FF",
                      color: "#1D4ED8",
                      borderColor: "#BFDBFE",
                    },
                    {
                      label: `${visibleDatasetNames.length} dataset${visibleDatasetNames.length === 1 ? "" : "s"}`,
                      bgcolor: "#ECFDF5",
                      color: "#047857",
                      borderColor: "#A7F3D0",
                    },
                    {
                      label: `${visibleAnalysisPoints.length.toLocaleString()} pts`,
                      bgcolor: "#F5F3FF",
                      color: "#6D28D9",
                      borderColor: "#DDD6FE",
                    },
                    {
                      label:
                        scaleMode === "global"
                          ? "Dynamic scale"
                          : scaleMode === "perPair"
                            ? "Single-pair scale"
                            : "Per-variable scale",
                      bgcolor: "#F8FAFC",
                      color: "#334155",
                      borderColor: "#E2E8F0",
                    },
                  ].map((chip) => (
                    <Chip
                      key={chip.label}
                      size="small"
                      label={chip.label}
                      sx={{
                        bgcolor: chip.bgcolor,
                        color: chip.color,
                        fontWeight: 700,
                        fontSize: "0.68rem",
                        height: 22,
                        border: `1px solid ${chip.borderColor}`,
                      }}
                    />
                  ))}
                </Box>
                <Typography
                  variant="body2"
                  sx={{
                    color: "#475569",
                    mt: 0.25,
                    maxWidth: 720,
                    lineHeight: 1.35,
                    fontSize: "0.76rem",
                  }}
                >
                  Compare variable relationships across datasets with
                  independent series colors, flexible scaling, trend analysis
                  and interactive zoom.
                </Typography>
              </Box>
            </Box>

            <Box
              sx={{
                display: "flex",
                gap: 1,
                flexWrap: "wrap",
                width: { xs: "100%", md: "auto" },
                flexShrink: 0,
              }}
            >
              <MuiTooltip title="Export the entire page as PNG or PDF">
                <Button
                  onClick={(event) => setExportMenuAnchor(event.currentTarget)}
                  disabled={isExportingPage}
                  aria-haspopup="menu"
                  variant="contained"
                  startIcon={<DownloadIcon />}
                  sx={{
                    textTransform: "none",
                    fontWeight: 600,
                    borderRadius: 2.5,
                    background:
                      "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
                    boxShadow: "0 4px 12px rgba(99, 102, 241, 0.25)",
                    px: 1.75,
                    py: 0.75,
                    minWidth: 0,
                    fontSize: "0.78rem",
                    "&:hover": {
                      background:
                        "linear-gradient(135deg, #1D4ED8 0%, #7c3aed 100%)",
                      boxShadow: "0 6px 16px rgba(99, 102, 241, 0.35)",
                    },
                  }}
                >
                  {isExportingPage ? "Exporting…" : "Export Page"}
                </Button>
              </MuiTooltip>
              <Menu
                anchorEl={exportMenuAnchor}
                open={Boolean(exportMenuAnchor)}
                onClose={() => setExportMenuAnchor(null)}
              >
                <MenuItem onClick={() => exportPage("png")}>PNG image</MenuItem>
                <MenuItem onClick={() => exportPage("pdf")}>PDF document</MenuItem>
              </Menu>
            </Box>
            {exportPageError && (
              <Alert severity="error" sx={{ mt: 1 }} data-html2canvas-ignore>
                {exportPageError}
              </Alert>
            )}
          </Box>
        </CardContent>
      </Card>

      <div ref={pageRef} style={{ order: 2 }}>
        <Card
          sx={{
            mb: 3.5,
            borderRadius: 3.5,
            boxShadow:
              "0 4px 24px rgba(15, 23, 42, 0.08), 0 1px 4px rgba(15, 23, 42, 0.04)",
            border: "1px solid rgba(229, 234, 242, 0.8)",
          }}
        >
          <CardContent sx={{ p: { xs: 1.75, sm: 2, md: 2.5 } }}>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 1.5,
                flexDirection: { xs: "column", sm: "row" },
                gap: 1.5,
              }}
            >
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  color: "#0F172A",
                  fontSize: { xs: "1.15rem", sm: "1.3rem", md: "1.5rem" },
                  textAlign: { xs: "center", sm: "left" },
                  letterSpacing: "-0.01em",
                }}
              >
                Multi-Variate Scatter Plot
                {scaleMode === "perPair" && currentPairLabel
                  ? ` - ${currentPairLabel}`
                  : ""}
              </Typography>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 0.75,
                  flexWrap: "wrap",
                }}
              >
                <ButtonGroup
                  variant="outlined"
                  size="small"
                  sx={{
                    "& .MuiButton-root": {
                      minWidth: 34,
                      px: 0.75,
                      borderColor: "#E2E8F0",
                      color: "#334155",
                    },
                  }}
                >
                  <MuiTooltip title="Zoom In">
                    <Button aria-label="Zoom in" onClick={zoomIn}>
                      <ZoomInIcon fontSize="small" />
                    </Button>
                  </MuiTooltip>
                  <MuiTooltip title="Zoom Out">
                    <Button aria-label="Zoom out" onClick={zoomOut}>
                      <ZoomOutIcon fontSize="small" />
                    </Button>
                  </MuiTooltip>
                  <MuiTooltip title="Reset Zoom">
                    <Button aria-label="Reset zoom" onClick={resetZoom}>
                      <CenterFocusStrongIcon fontSize="small" />
                    </Button>
                  </MuiTooltip>
                </ButtonGroup>
                <SaveVisualizationButton
                  elementId="visualization-content"
                  fileNamePrefix="multivariate_scatter"
                  variableNames={[...selectedXVars, ...selectedYVars].filter(
                    Boolean,
                  )}
                />
                <MuiTooltip title="Download Plot as PNG">
                  <Button
                    variant="outlined"
                    onClick={downloadChartAsPNG}
                    startIcon={<DownloadIcon />}
                    size="small"
                    sx={{
                      textTransform: "none",
                      fontWeight: 600,
                      height: 34,
                      borderRadius: 2,
                      borderColor: "#C7D2FE",
                      color: "#1D4ED8",
                      bgcolor: "#F5F7FF",
                    }}
                  >
                    Download PNG
                  </Button>
                </MuiTooltip>
                <Button
                  variant="outlined"
                  startIcon={<TuneIcon />}
                  onClick={openSettingsModal}
                  size="small"
                  sx={{
                    textTransform: "none",
                    fontWeight: 600,
                    height: 34,
                    borderRadius: 2,
                    borderColor: "#E2E8F0",
                    color: "#334155",
                  }}
                >
                  Chart Settings
                </Button>
              </Box>
            </Box>

            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.75,
                mb: 1.5,
                px: 1.25,
                py: 0.75,
                bgcolor: "#F8FAFC",
                border: "1px solid #E8EDF5",
                borderRadius: 2,
                color: "#475569",
              }}
            >
              <PanToolIcon sx={{ fontSize: 15, color: "#6366F1" }} />
              <Typography variant="caption" sx={{ lineHeight: 1.4 }}>
                Scroll to zoom, drag to pan. Overlapping points are slightly
                offset for visibility.
              </Typography>
            </Box>
            {allPairs.length > 0 && renderLegendBlock()}
            {!hasData ? (
              <Alert
                severity="info"
                sx={{ width: "100%", my: 3, borderRadius: 3 }}
              >
                No data available for the selected variables
              </Alert>
            ) : (
              <Card
                sx={{
                  mb: 3.5,
                  borderRadius: 3,
                  border: "1px solid rgba(229, 234, 242, 0.8)",
                  boxShadow: "0 4px 20px rgba(15, 23, 42, 0.06)",
                  overflow: "hidden",
                  bgcolor: "#fff",
                }}
              >
                <CardContent sx={{ p: 0 }}>
                  <Box sx={{ width: "100%", position: "relative" }}>
                    <div
                      ref={containerRef}
                      data-ai-analysis-image="multivariate-scatter"
                      className="abhitech-plot-area"
                      style={{
                        width: "100%",
                        height: chartHeight,
                        position: "relative",
                        overflow: "hidden",
                        border: "1px solid #E2E8F0",
                        borderRadius: 16,
                        background:
                          "linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%)",
                        boxShadow: "inset 0 1px 3px rgba(15, 23, 42, 0.04)",
                      }}
                    >
                      <svg
                        ref={svgRef}
                        style={{
                          width: chartWidth || "100%",
                          height: chartHeight,
                          display: "block",
                          position: "absolute",
                          top: 0,
                          left: 0,
                        }}
                      ></svg>
                      <canvas
                        ref={canvasRef}
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          width: chartWidth || "100%",
                          height: chartHeight,
                          pointerEvents: "none",
                        }}
                      />
                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          width: "100%",
                          height: "100%",
                          zIndex: 10,
                          pointerEvents: "auto",
                          background: "transparent",
                          cursor: isDragging ? "grabbing" : "grab",
                        }}
                        onWheel={(e) => {
                          if (e.cancelable) e.preventDefault();
                          if (zoomRef.current && zoomRectRef.current) {
                            const zoomRect = d3.select(zoomRectRef.current);
                            const rect =
                              zoomRectRef.current.getBoundingClientRect();
                            const x = e.clientX - rect.left;
                            const y = e.clientY - rect.top;
                            const scale = e.deltaY > 0 ? 0.9 : 1.1;
                            zoomRect.call(zoomRef.current.scaleBy, scale, [
                              x,
                              y,
                            ]);
                          }
                        }}
                        onMouseDown={(e) => {
                          if (
                            e.button === 0 &&
                            zoomRef.current &&
                            zoomRectRef.current
                          ) {
                            setIsDragging(true);
                            setDragStart({ x: e.clientX, y: e.clientY });
                            if (e.cancelable) e.preventDefault();
                          }
                        }}
                        onMouseMove={(e) => {
                          handleCanvasMouseMove(e);
                          if (
                            isDragging &&
                            zoomRef.current &&
                            zoomRectRef.current
                          ) {
                            const dx = e.clientX - dragStart.x;
                            const dy = e.clientY - dragStart.y;
                            if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
                              const zoomRect = d3.select(zoomRectRef.current);
                              const ct = d3.zoomTransform(zoomRectRef.current);
                              const newTransform = ct.translate(
                                dx / ct.k,
                                dy / ct.k,
                              );
                              zoomRect.call(
                                zoomRef.current.transform,
                                newTransform,
                              );
                              setDragStart({ x: e.clientX, y: e.clientY });
                            }
                          }
                        }}
                        onMouseUp={() => setIsDragging(false)}
                        onMouseLeave={() => {
                          setIsDragging(false);
                          handleCanvasMouseOut();
                        }}
                      />
                      <Box
                        sx={{
                          position: "absolute",
                          top: { xs: 8, sm: 12 },
                          right: { xs: 8, sm: 20 },
                          zIndex: 1000,
                          pointerEvents: "none",
                          display: "flex",
                          alignItems: "center",
                          gap: { xs: 0.5, sm: 1.5 },
                          background: "rgba(255,255,255,0.97)",
                          p: { xs: "4px 7px", sm: "8px 14px" },
                          borderRadius: "8px",
                          border: "1px solid rgba(0,0,0,0.12)",
                          boxShadow: "0 3px 10px rgba(0,0,0,0.15)",
                        }}
                      >
                        <Box
                          sx={{
                            width: { xs: 24, sm: 36 },
                            height: { xs: 24, sm: 36 },
                            flexShrink: 0,
                          }}
                        >
                          <img
                            src={logo}
                            alt="Abhitech Logo"
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: "50%",
                              objectFit: "contain",
                            }}
                          />
                        </Box>
                        <Box>
                          <Box
                            sx={{
                              fontSize: { xs: "8px", sm: "11px" },
                              lineHeight: "1.4",
                              color: "#666",
                            }}
                          >
                            Powered by
                          </Box>
                          <Box
                            sx={{
                              fontSize: { xs: "10px", sm: "13px" },
                              fontWeight: "bold",
                              color: "#1976d2",
                              lineHeight: "1.4",
                            }}
                          >
                            Abhitech's AbhiStat
                          </Box>
                        </Box>
                      </Box>
                      {visibleAnnotations.map((ann) => {
                        if (!annotationRefs.current[ann.id]) {
                          annotationRefs.current[ann.id] = createRef();
                        }
                        return (
                          <Draggable
                            key={ann.id}
                            nodeRef={annotationRefs.current[ann.id]}
                            position={
                              annotationPositions[ann.id] || { x: 120, y: 120 }
                            }
                            onDrag={(e, data) =>
                              handleAnnotationDrag(ann.id, data)
                            }
                            onStop={(e, data) =>
                              handleAnnotationDragStop(ann.id, data)
                            }
                            bounds="parent"
                          >
                            <Box
                              ref={annotationRefs.current[ann.id]}
                              sx={{
                                position: "absolute",
                                zIndex: 998,
                                cursor: "grab",
                                background: "rgba(255, 255, 255, 0.98)",
                                border: "2px solid rgba(99, 102, 241, 0.3)",
                                borderRadius: "8px",
                                padding: "8px 14px",
                                boxShadow:
                                  "0 4px 16px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.08)",
                                minWidth: 90,
                                userSelect: "none",
                                backdropFilter: "blur(8px)",
                                transition: "box-shadow 0.2s ease",
                                "&:hover": {
                                  boxShadow:
                                    "0 6px 24px rgba(15, 23, 42, 0.16), 0 3px 8px rgba(15, 23, 42, 0.1)",
                                },
                              }}
                            >
                              {ann.field && (
                                <Typography
                                  variant="caption"
                                  sx={{
                                    display: "block",
                                    fontWeight: 700,
                                    color: "#6366F1",
                                    fontSize: "11px",
                                    marginBottom: "2px",
                                  }}
                                >
                                  {ann.field}
                                </Typography>
                              )}
                              <Typography
                                variant="body2"
                                sx={{
                                  fontSize: "13px",
                                  color: "#0F172A",
                                  fontWeight: 500,
                                  lineHeight: 1.4,
                                }}
                              >
                                {ann.text || "(empty)"}
                              </Typography>
                            </Box>
                          </Draggable>
                        );
                      })}
                      {tooltip.visible && tooltip.data && (
                        <Paper
                          elevation={4}
                          sx={{
                            position: "absolute",
                            left: Math.min(
                              tooltip.x + 10,
                              window.innerWidth - 320,
                            ),
                            top: Math.max(tooltip.y - 10, 10),
                            p: { xs: 1.75, md: 2.25 },
                            backgroundColor: "rgba(255, 255, 255, 0.98)",
                            maxWidth: { xs: 260, md: 320 },
                            borderRadius: 3,
                            border: "2px solid",
                            borderColor:
                              getPairBaseColor(tooltip.data.pairKey) ||
                              "divider",
                            boxShadow:
                              "0 12px 40px rgba(15, 23, 42, 0.18), 0 4px 12px rgba(15, 23, 42, 0.12)",
                            pointerEvents: "none",
                            zIndex: 1000,
                            backdropFilter: "blur(8px)",
                            animation: "fadeIn 0.15s ease-out",
                          }}
                        >
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1,
                              mb: 1,
                            }}
                          >
                            <Box
                              sx={{
                                width: 12,
                                height: 12,
                                borderRadius: "50%",
                                bgcolor: getPointColor(
                                  tooltip.data.pairKey,
                                  tooltip.data.dataset,
                                ),
                                border: `2px solid ${getPairBaseColor(tooltip.data.pairKey)}`,
                                flexShrink: 0,
                                boxShadow: "0 2px 6px rgba(0, 0, 0, 0.15)",
                              }}
                            />
                            <Typography
                              variant="subtitle2"
                              sx={{
                                color: getPairBaseColor(tooltip.data.pairKey),
                                fontWeight: 700,
                                fontSize: "0.9rem",
                              }}
                            >
                              {tooltip.data.dataset} — {tooltip.data.xLabel} vs{" "}
                              {tooltip.data.yLabel}
                            </Typography>
                          </Box>
                          <Box
                            sx={{
                              display: "flex",
                              flexDirection: "column",
                              gap: 0.5,
                            }}
                          >
                            <Typography
                              variant="body2"
                              sx={{ fontSize: "0.85rem", color: "#334155" }}
                            >
                              <span
                                style={{ fontWeight: 600, color: "#0F172A" }}
                              >
                                {tooltip.data.xLabel}:
                              </span>{" "}
                              {formatValue(
                                tooltip.data.xDisplay,
                                tooltip.data.x > 1e12,
                              )}
                            </Typography>
                            <Typography
                              variant="body2"
                              sx={{ fontSize: "0.85rem", color: "#334155" }}
                            >
                              <span
                                style={{ fontWeight: 600, color: "#0F172A" }}
                              >
                                {tooltip.data.yLabel}:
                              </span>{" "}
                              {formatValue(
                                tooltip.data.yDisplay,
                                tooltip.data.y > 1e12,
                              )}
                            </Typography>
                          </Box>
                        </Paper>
                      )}
                    </div>
                  </Box>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>

        <Box sx={{ order: 3 }}>
          <SummaryCards />
        </Box>
        <Box sx={{ order: 4 }}>
          <InsightsPanel />
        </Box>
      </div>
    </Box>
  );
};

export default MultiVariateScatterPlotTab;
