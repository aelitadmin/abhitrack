import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
    Box, Typography, Card, CardContent, Grid, Alert, TextField, Autocomplete,
    IconButton, Tooltip as MuiTooltip, ToggleButton, ToggleButtonGroup,
    useTheme, useMediaQuery, Button, Switch, FormControlLabel, Collapse,
    List, ListItem, ListItemText, ListItemIcon, Slider, Divider, Chip, Menu, MenuItem
} from '@mui/material';
import DebouncedTextField from '../DebouncedTextField';
import {
    ResponsiveContainer, ComposedChart, Area, Bar, XAxis, YAxis,
    CartesianGrid, Tooltip, Legend, Line
} from 'recharts';
import DownloadIcon from '@mui/icons-material/Download';
import PanToolIcon from '@mui/icons-material/PanTool';
import SettingsIcon from '@mui/icons-material/Settings';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import InfoIcon from '@mui/icons-material/Info';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import BarChartIcon from '@mui/icons-material/BarChart';
import * as d3 from 'd3';
import logo from "../../assets/abhitech-logo.png";
import html2canvas from "html2canvas";
import { downloadCanvas } from "../../utils/exportCanvas";
import ChartSettingsModal from '../ChartSettingsModal';
import SaveVisualizationButton from '../SaveVisualizationButton';


const COLOR_PAIRS = [
    { with: '#6366F1', without: '#A5B4FC' },  
    { with: '#EC4899', without: '#F9A8D4' },  
    { with: '#10B981', without: '#6EE7B7' },  
    { with: '#F59E0B', without: '#FCD34D' },  
    { with: '#8B5CF6', without: '#DDD6FE' }, 
    { with: '#EF4444', without: '#FCA5A5' },  
    { with: '#06B6D4', without: '#67E8F9' },  
    { with: '#F97316', without: '#FDBA74' },  
    { with: '#3B82F6', without: '#93C5FD' },  
    { with: '#14B8A6', without: '#5EEAD4' },  
];

const SINGLE_COLORS = {
    withProduct:    { area: '#6366F1', bar: '#A5B4FC' },   
    withoutProduct: { area: '#EC4899', bar: '#F9A8D4' },   
};
const DATASET_COLORS = [
    { area: '#6366F1', bar: '#A5B4FC' },  
    { area: '#EC4899', bar: '#F9A8D4' },  
    { area: '#10B981', bar: '#6EE7B7' },  
    { area: '#F59E0B', bar: '#FCD34D' },  
    { area: '#8B5CF6', bar: '#DDD6FE' },  
    { area: '#EF4444', bar: '#FCA5A5' },  
    { area: '#06B6D4', bar: '#67E8F9' },  
    { area: '#F97316', bar: '#FDBA74' },  
    { area: '#059669', bar: '#6EE7B7' },  
    { area: '#EA580C', bar: '#FDBA74' },  
    { area: '#4338CA', bar: '#A5B4FC' },  
    { area: '#0D9488', bar: '#5EEAD4' },  
    { area: '#7C3AED', bar: '#DDD6FE' },  
    { area: '#DB2777', bar: '#FBCFE8' },  
    { area: '#D97706', bar: '#FDE68A' },  
    { area: '#475569', bar: '#D6D3D1' },  
];

const DEFAULT_COMBINED_COLOR_OPTIONS = [
    '#6366F1', '#EC4899', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#06B6D4', '#F97316', '#3B82F6', '#14B8A6'
];

const lightenHexColor = (color, amount = 0.68) => {
    const match = /^#?([a-f\d]{6})$/i.exec(color);
    if (!match) return color;

    const channels = match[1].match(/.{2}/g).map((channel) => parseInt(channel, 16));
    const lightened = channels.map((channel) =>
        Math.round(channel + (255 - channel) * amount)
    );
    return `#${lightened.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
};

const buildNiceAxisTicks = (min, max, intervals = 4) => {
    if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return undefined;

    const rawStep = (max - min) / intervals;
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const normalizedStep = rawStep / magnitude;
    const stepMultiplier = [1, 2, 2.5, 4, 5, 10].find((candidate) => candidate >= normalizedStep) || 10;
    const step = stepMultiplier * magnitude;
    const ticks = [];

    for (let tick = Math.ceil(min / step) * step; tick < max; tick += step) {
        ticks.push(Number(tick.toPrecision(12)));
    }

    const lastTick = ticks[ticks.length - 1];
    if (!ticks.length || Math.abs(lastTick - max) > Math.abs(max) * 1e-10) {
        ticks.push(Number(max.toPrecision(12)));
    }

    return ticks;
};

const AxisControlPanel = ({
    title,
    columnName,
    xLabel,
    setXLabel,
    yLabel,
    setYLabel,
    xMin,
    setXMin,
    xMax,
    setXMax,
    yMin,
    setYMin,
    yMax,
    setYMax,
    dataMin,
    dataMax,
    fitYAxisToPeak = false,
    chartColor,
    setChartColor,
}) => {
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [localXLabel, setLocalXLabel] = useState(xLabel || '');
    const [localYLabel, setLocalYLabel] = useState(yLabel || '');

    useEffect(() => {
        setLocalXLabel(xLabel || '');
    }, [xLabel]);

    useEffect(() => {
        setLocalYLabel(yLabel || '');
    }, [yLabel]);

    const handleXLabelChange = (event) => {
        const nextValue = event.target.value;
        setLocalXLabel(nextValue);
        setXLabel(nextValue);
    };

    const handleYLabelChange = (event) => {
        const nextValue = event.target.value;
        setLocalYLabel(nextValue);
        setYLabel(nextValue);
    };

    return (
        <Card elevation={0} sx={{ mb: 2, borderRadius: 2.5, border: '1px solid #E5EAF2', boxShadow: '0 4px 16px rgba(15,23,42,.04)', overflow: 'hidden' }}>
            <Box sx={{ px: 2, py: 1.5, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: '#FAFBFD', transition: 'background-color .18s ease', '&:hover': { bgcolor: '#F4F7FB' } }} onClick={() => setShowAdvanced(!showAdvanced)}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><SettingsIcon fontSize="small" color="primary" /><Typography variant="subtitle2" sx={{ fontWeight: 500 }}>{title} Axis Settings</Typography></Box>
                <IconButton size="small" sx={{ transform: showAdvanced ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.3s ease' }}><ExpandMoreIcon /></IconButton>
            </Box>
            <Collapse in={showAdvanced}><Divider />
                <CardContent sx={{ p: 2 }}>
                    <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                            <TextField label="X-Axis Label" value={localXLabel} onChange={handleXLabelChange} fullWidth size="small" placeholder={`e.g., ${columnName || 'Variable'}`} />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField label="Y-Axis Label" value={localYLabel} onChange={handleYLabelChange} fullWidth size="small" placeholder="e.g., Mean of Parameter" />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>X-Axis Range (Optional)</Typography>
                            <Box sx={{ display: 'flex', gap: 2 }}>
                                <TextField label={`Min (Data: ${dataMin?.toFixed(2) || 'N/A'})`} type="number" value={xMin} onChange={(e) => setXMin(e.target.value)} size="small" placeholder="Auto" sx={{ flex: 1 }} />
                                <TextField label={`Max (Data: ${dataMax?.toFixed(2) || 'N/A'})`} type="number" value={xMax} onChange={(e) => setXMax(e.target.value)} size="small" placeholder="Auto" sx={{ flex: 1 }} />
                            </Box>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>Y-Axis Range (Optional)</Typography>
                            {fitYAxisToPeak && (
                                <>
                                    <TextField label="Y-Axis Min" type="number" value={yMin} onChange={(e) => setYMin(e.target.value)} size="small" placeholder="Auto" fullWidth />
                                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                                        Each chart&apos;s maximum is set to its highest value.
                                    </Typography>
                                </>
                            )}
                            {!fitYAxisToPeak && (
                                <Box sx={{ display: 'flex', gap: 2 }}>
                                    <TextField label="Y-Axis Min" type="number" value={yMin} onChange={(e) => setYMin(e.target.value)} size="small" placeholder="Auto" sx={{ flex: 1 }} />
                                    <TextField label="Y-Axis Max" type="number" value={yMax} onChange={(e) => setYMax(e.target.value)} size="small" placeholder="Auto" sx={{ flex: 1 }} />
                                </Box>
                            )}
                        </Grid>
                        {chartColor && setChartColor && (
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    label="Distribution Color"
                                    type="color"
                                    value={chartColor}
                                    onChange={(event) => setChartColor(event.target.value)}
                                    fullWidth
                                    size="small"
                                    InputLabelProps={{ shrink: true }}
                                    inputProps={{ 'aria-label': `${title} distribution color` }}
                                    sx={{
                                        '& input': {
                                            height: 28,
                                            p: 0.5,
                                            cursor: 'pointer',
                                        },
                                    }}
                                />
                            </Grid>
                        )}
                    </Grid>
                </CardContent>
            </Collapse>
        </Card>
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
        if (localValue.trim()) {
            onChange(localValue.trim());
        }
        setEditing(false);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') handleConfirm();
        if (e.key === 'Escape') {
            setLocalValue(value);
            setEditing(false);
        }
    };

    if (editing) {
        return (
            <input
                ref={inputRef}
                value={localValue}
                onChange={e => setLocalValue(e.target.value)}
                onBlur={handleConfirm}
                onKeyDown={handleKeyDown}
                style={{
                    border: `1.5px solid ${color}`,
                    borderRadius: '6px',
                    padding: '2px 8px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: color,
                    background: '#fff',
                    outline: 'none',
                    width: '120px',
                    fontFamily: 'inherit',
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
                color: color,
                fontSize: '0.75rem',
                cursor: 'text',
                borderBottom: `1px dashed ${color}`,
                paddingBottom: '1px',
            }}
        >
            {value}
        </span>
    );
};

const DistributionCurveTab = ({
    availableColumns = [], withProductData, withoutProductData,
    datasets = [],
    initialSelectedColumns,
    chartOnly = false,
    referenceColumn,
    clientName = '', plantName = '', productName = ''
}) => {
    const chartColumns = useMemo(
        () => {
            if (!chartOnly) return availableColumns;
            const primaryColumn = availableColumns.includes(referenceColumn)
                ? referenceColumn
                : availableColumns[0];
            return primaryColumn ? [primaryColumn] : [];
        },
        [availableColumns, chartOnly, referenceColumn],
    );

    const [selectedColumns, setSelectedColumns] = useState(() =>
        chartOnly
            ? chartColumns
            : initialSelectedColumns?.length
                ? initialSelectedColumns
                : []
    );
    const [viewMode, setViewMode] = useState('combined');
    const [singleViewType, setSingleViewType] = useState('withProduct');

    const [yAxisColumn, setYAxisColumn] = useState('');
    const [singleYAxisColumn, setSingleYAxisColumn] = useState('');
    const [separateYAxisColumn, setSeparateYAxisColumn] = useState('');
    const [yAggregation, setYAggregation] = useState('frequency');

    const [settingsModalOpen, setSettingsModalOpen] = useState(false);
    const [showInsights, setShowInsights] = useState(false);
    const [showSummaryCards, setShowSummaryCards] = useState(false);

    const [combinedLegendLabels, setCombinedLegendLabels] = useState({});
    const [combinedXAxisLabel, setCombinedXAxisLabel] = useState('');
    const [combinedYAxisLabel, setCombinedYAxisLabel] = useState('');
    const [combinedXAxisMin, setCombinedXAxisMin] = useState('');
    const [combinedXAxisMax, setCombinedXAxisMax] = useState('');
    const [combinedYAxisMin, setCombinedYAxisMin] = useState('');
    const [combinedYAxisMax, setCombinedYAxisMax] = useState('');
    const [combinedDatasetColors, setCombinedDatasetColors] = useState({});

    const [columnColorMap, setColumnColorMap] = useState({});
    const [datasetLabels, setDatasetLabels] = useState({});
    const [hiddenDatasets, setHiddenDatasets] = useState({});
    const [singleColumn, setSingleColumn] = useState('');
    const [singleLegendLabel, setSingleLegendLabel] = useState('Value');
    const [singleXAxisLabel, setSingleXAxisLabel] = useState('');
    const [singleYAxisLabel, setSingleYAxisLabel] = useState('');
    const [singleXAxisMin, setSingleXAxisMin] = useState('');
    const [singleXAxisMax, setSingleXAxisMax] = useState('');
    const [singleYAxisMin, setSingleYAxisMin] = useState('');
    const [singleYAxisMax, setSingleYAxisMax] = useState('');

    const [separateColumn, setSeparateColumn] = useState('');
    const [separateDatasetColors, setSeparateDatasetColors] = useState({});
    const [separateLegendLabels, setSeparateLegendLabels] = useState({
        withProduct: 'With Product', withoutProduct: 'Without Product',
    });
    const [separateXAxisLabel, setSeparateXAxisLabel] = useState('');
    const [separateYAxisLabel, setSeparateYAxisLabel] = useState('');
    const [separateXAxisMin, setSeparateXAxisMin] = useState('');
    const [separateXAxisMax, setSeparateXAxisMax] = useState('');
    const [separateYAxisMin, setSeparateYAxisMin] = useState('');
    const [separateYAxisMax, setSeparateYAxisMax] = useState('');

    const [showGrid, setShowGrid] = useState(true);
    const [showDataPoints, setShowDataPoints] = useState(false);
    const [showNumberOfPoints, setShowNumberOfPoints] = useState(false);
    const [showAreaChart, setShowAreaChart] = useState(true);
    const [areaOpacity, setAreaOpacity] = useState(0.75);
    const [binCount, setBinCount] = useState(20);
    const [showStatistics, setShowStatistics] = useState(false);
    const [showOutliers, setShowOutliers] = useState(false);

    const activeYAxisColumn = viewMode === 'combined'
        ? yAxisColumn
        : viewMode === 'separate'
            ? separateYAxisColumn
            : singleYAxisColumn;

    useEffect(() => {
        if (!activeYAxisColumn) {
            setYAggregation('frequency');
            setShowNumberOfPoints(false);
        }
    }, [activeYAxisColumn]);

    const [filterColumn, setFilterColumn] = useState('');
    const [filterMin, setFilterMin] = useState('');
    const [filterMax, setFilterMax] = useState('');

    const combinedChartRef = useRef(null);
    const withoutProductChartRef = useRef(null);
    const withProductChartRef = useRef(null);
    const pageRef = useRef(null);
    const [exportMenuAnchor, setExportMenuAnchor] = useState(null);
    const [isExportingPage, setIsExportingPage] = useState(false);
    const [exportPageError, setExportPageError] = useState("");

    const isValidDateValue = (value) => {
        if (value instanceof Date && !isNaN(value.getTime())) return true;
        if (typeof value === 'number') {
            if (value > 1e11) return true;
            if (Number.isInteger(value) && value >= 25000 && value <= 50000) {
                const date = new Date((value - 25569) * 86400 * 1000);
                return !isNaN(date.getTime()) && date.getFullYear() >= 1900 && date.getFullYear() <= 2100;
            }
            return false;
        }
        if (typeof value === 'string') {
            const str = value.trim();
            if (!str) return false;
            const date = new Date(str);
            if (!isNaN(date.getTime())) {
                const year = date.getFullYear();
                return year >= 1900 && year <= 2100;
            }
        }
        return false;
    };

    const parseDateTimeFromInput = (inputValue) => {
        if (!inputValue) return null;
        if (typeof inputValue === 'number') {
            return inputValue;
        }
        const date = new Date(inputValue);
        return isNaN(date.getTime()) ? null : date.getTime();
    };

    const parseValue = (value, treatAsDateTime) => {
        if (treatAsDateTime) {
            if (value instanceof Date && !isNaN(value.getTime())) {
                return value.getTime();
            }
            if (typeof value === 'number') {
                if (value > 1e11) {
                    return value;
                }
                if (Number.isInteger(value) && value >= 25000 && value <= 50000) {
                    const date = new Date((value - 25569) * 86400 * 1000);
                    return isNaN(date.getTime()) ? null : date.getTime();
                }
                return null;
            }
            if (typeof value === 'string') {
                const date = new Date(value.trim());
                return isNaN(date.getTime()) ? null : date.getTime();
            }
            return null;
        }
        const num = Number(value);
        return isNaN(num) ? null : num;
    };

    const isDateTimeColumn = (allRows, columnName) => {
        if (!allRows || allRows.length === 0 || !columnName) return false;
        const sampleValues = allRows.slice(0, 10).map(row => row?.[columnName]).filter(val => val != null);
        if (sampleValues.length === 0) return false;

        let dateCount = 0;
        for (const val of sampleValues) {
            if (isValidDateValue(val)) {
                dateCount++;
            }
        }

        return dateCount >= Math.ceil(sampleValues.length * 0.7);
    };

    const columnIsDateTime = useMemo(() => {
        const all = [...(withProductData || []), ...(withoutProductData || [])];
        return isDateTimeColumn(all, filterColumn);
    }, [withProductData, withoutProductData, filterColumn]);

    
    const allDatasets = useMemo(() => {
        const applyFilter = (data) => {
            if (!filterColumn || !data) return data || [];
            const minVal = columnIsDateTime
                ? (filterMin ? parseDateTimeFromInput(filterMin) : null)
                : (filterMin !== '' ? Number.parseFloat(filterMin) : null);
            const maxVal = columnIsDateTime
                ? (filterMax ? parseDateTimeFromInput(filterMax) : null)
                : (filterMax !== '' ? Number.parseFloat(filterMax) : null);
            if (minVal == null && maxVal == null) return data;
            return data.filter(row => {
                const raw = row?.[filterColumn];
                if (raw == null) return false;
                const v = parseValue(raw, columnIsDateTime);
                if (v == null) return false;
                if (minVal != null && v < minVal) return false;
                if (maxVal != null && v > maxVal) return false;
                return true;
            });
        };

        const sourceDatasets = datasets.length > 0
            ? datasets
            : [
                { name: 'Data 1', data: withProductData || [] },
                { name: 'Data 2', data: withoutProductData || [] },
            ].filter(d => d.data.length > 0);

        return sourceDatasets.map(d => ({
            ...d,
            data: applyFilter(d.data)
        }));
    }, [datasets, withProductData, withoutProductData, filterColumn, filterMin, filterMax, columnIsDateTime]);

    useEffect(() => {
        if (!allDatasets.length) return;
        setCombinedDatasetColors(prev => {
            const next = { ...prev };
            allDatasets.forEach((dataset, index) => {
                const key = dataset.name || `dataset${index}`;
                if (!next[key]) {
                    next[key] = DATASET_COLORS[index % DATASET_COLORS.length].area;
                }
            });
            return next;
        });
    }, [allDatasets]);

    const getDatasetColor = (dataset, datasetIndex) => {
        const key = dataset.name || `dataset${datasetIndex}`;
        return combinedDatasetColors[key] || DATASET_COLORS[datasetIndex % DATASET_COLORS.length].area;
    };
    const getDatasetLabel = (dataset) => {
        return datasetLabels[dataset.name] || dataset.name;
    };

    const toggleDataset = (datasetName) => {
        setHiddenDatasets(prev => ({
            ...prev,
            [datasetName]: !prev[datasetName]
        }));
    };

    const isDatasetHidden = (datasetName) => {
        return !!hiddenDatasets[datasetName];
    };

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const isTablet = useMediaQuery(theme.breakpoints.down('md'));

    
    const ui = {
        page: {
            minHeight: '100%',
            background: 'linear-gradient(180deg, #F6F8FC 0%, #FBFCFE 38%, #FFFFFF 100%)',
            borderRadius: 3,
        },
        surface: {
            border: '1px solid #E5EAF2',
            borderRadius: 3,
            boxShadow: '0 8px 28px rgba(15, 23, 42, 0.055)',
            backgroundImage: 'none',
            bgcolor: '#FFFFFF',
        },
        softSurface: {
            border: '1px solid #E8EDF5',
            borderRadius: 2.5,
            boxShadow: 'none',
            backgroundImage: 'none',
            bgcolor: '#FAFBFD',
        },
        sectionTitle: {
            fontWeight: 800,
            color: '#172B4D',
            letterSpacing: '-0.015em',
        },
        eyebrow: {
            fontSize: '0.68rem',
            fontWeight: 800,
            letterSpacing: '0.08em',
            color: '#94A3B8',
            textTransform: 'uppercase',
        },
    };

    
    const generateFileName = (visualizationName) => {
        const parts = [];
        if (clientName) parts.push(clientName.replace(/\s+/g, '_'));
        if (plantName) parts.push(plantName.replace(/\s+/g, '_'));
        if (productName) parts.push(productName.replace(/\s+/g, '_'));
        parts.push(visualizationName.replace(/\s+/g, '_'));
        return parts.join('-');
    };

    useEffect(() => {
        const newMap = { ...columnColorMap };
        let idx = Object.keys(columnColorMap).length;
        selectedColumns.forEach(col => {
            if (!newMap[col]) {
                newMap[col] = COLOR_PAIRS[idx % COLOR_PAIRS.length];
                idx++;
            }
        });
        setColumnColorMap(newMap);
    }, [selectedColumns]);

    useEffect(() => {
        if (chartOnly) {
            setSelectedColumns(chartColumns);
        } else if (initialSelectedColumns?.length) {
            setSelectedColumns(initialSelectedColumns);
        }
    }, [chartOnly, chartColumns, initialSelectedColumns]);

    useEffect(() => {
        const primaryColumn = referenceColumn || availableColumns[0];
        if (primaryColumn && !singleColumn) setSingleColumn(primaryColumn);
        if (primaryColumn && !separateColumn) setSeparateColumn(primaryColumn);
    }, [availableColumns, referenceColumn, singleColumn, separateColumn]);

    const columnDateTimeMap = useMemo(() => {
        const all = [...(withProductData || []), ...(withoutProductData || [])];
        const map = {};
        (availableColumns || []).forEach(col => {
            map[col] = isDateTimeColumn(all, col);
        });
        return map;
    }, [availableColumns, withProductData, withoutProductData]);

    const parseRowValue = useCallback((row, column) => {
        if (!row || !column) return null;
        const raw = row[column];
        if (raw == null) return null;
        return parseValue(raw, columnDateTimeMap[column]);
    }, [columnDateTimeMap, parseValue]);

    const filteredWithProductData = useMemo(() => {
        if (!filterColumn) return withProductData || [];
        const minVal = columnIsDateTime ? (filterMin ? parseDateTimeFromInput(filterMin) : null) : (filterMin !== '' ? Number.parseFloat(filterMin) : null);
        const maxVal = columnIsDateTime ? (filterMax ? parseDateTimeFromInput(filterMax) : null) : (filterMax !== '' ? Number.parseFloat(filterMax) : null);
        if (minVal == null && maxVal == null) return withProductData || [];
        return (withProductData || []).filter(row => {
            const raw = row?.[filterColumn];
            if (raw == null) return false;
            const v = parseValue(raw, columnIsDateTime);
            if (v == null) return false;
            if (minVal != null && v < minVal) return false;
            if (maxVal != null && v > maxVal) return false;
            return true;
        });
    }, [withProductData, filterColumn, filterMin, filterMax, columnIsDateTime]);

    const filteredWithoutProductData = useMemo(() => {
        if (!filterColumn) return withoutProductData || [];
        const minVal = columnIsDateTime ? (filterMin ? parseDateTimeFromInput(filterMin) : null) : (filterMin !== '' ? Number.parseFloat(filterMin) : null);
        const maxVal = columnIsDateTime ? (filterMax ? parseDateTimeFromInput(filterMax) : null) : (filterMax !== '' ? Number.parseFloat(filterMax) : null);
        if (minVal == null && maxVal == null) return withoutProductData || [];
        return (withoutProductData || []).filter(row => {
            const raw = row?.[filterColumn];
            if (raw == null) return false;
            const v = parseValue(raw, columnIsDateTime);
            if (v == null) return false;
            if (minVal != null && v < minVal) return false;
            if (maxVal != null && v > maxVal) return false;
            return true;
        });
    }, [withoutProductData, filterColumn, filterMin, filterMax, columnIsDateTime]);

    const resetLocalFilter = () => { setFilterColumn(''); setFilterMin(''); setFilterMax(''); };

    
    
    const calculateDistributionStats = (data, column) => {
        if (!data || data.length === 0) return null;
        const values = data.map(row => parseRowValue(row, column)).filter(val => val != null);
        if (values.length === 0) return null;
        return {
            count: values.length,
            mean: d3.mean(values).toFixed(2),
            median: d3.median(values).toFixed(2),
            std: d3.deviation(values).toFixed(2),
            min: d3.min(values).toFixed(2),
            max: d3.max(values).toFixed(2),
            q1: d3.quantile(values, 0.25).toFixed(2),
            q3: d3.quantile(values, 0.75).toFixed(2),
            iqr: (d3.quantile(values, 0.75) - d3.quantile(values, 0.25)).toFixed(2),
            range: (d3.max(values) - d3.min(values)).toFixed(2)
        };
    };

    const calculateSkewness = (data, column) => {
        if (!data || data.length === 0) return null;
        const values = data.map(row => parseRowValue(row, column)).filter(val => val != null);
        if (values.length < 3) return null;
        const mean = d3.mean(values);
        const std = d3.deviation(values);
        const skewness = values.reduce((sum, val) => sum + Math.pow((val - mean) / std, 3), 0) / values.length;
        return {
            value: skewness.toFixed(3),
            interpretation: Math.abs(skewness) < 0.5 ? 'Symmetric' : skewness > 0 ? 'Right-skewed' : 'Left-skewed'
        };
    };

    const detectOutliers = (data, column, threshold = 1.5) => {
        if (!data || data.length === 0) return [];
        const values = data.map(row => parseRowValue(row, column)).filter(v => v != null);
        if (values.length < 4) return [];
        const q1 = d3.quantile(values, 0.25);
        const q3 = d3.quantile(values, 0.75);
        const iqr = q3 - q1;
        return values.filter(v => v < q1 - threshold * iqr || v > q3 + threshold * iqr);
    };

    const assessDataQuality = (data, column) => {
        if (!data || data.length === 0) return null;
        const values = data.map(row => parseRowValue(row, column)).filter(v => v != null);
        const completeness = (values.length / data.length) * 100;
        const outliers = detectOutliers(data, column);
        const outlierPct = (outliers.length / values.length) * 100;
        let quality = 'Excellent'; let score = 100;
        if (completeness < 80) { quality = 'Poor'; score -= 40; }
        else if (completeness < 95) { quality = 'Fair'; score -= 20; }
        if (outlierPct > 10) { quality = 'Poor'; score -= 30; }
        else if (outlierPct > 5) { quality = 'Fair'; score -= 15; }
        return { quality, score: Math.max(0, score), completeness: completeness.toFixed(1), outlierPercentage: outlierPct.toFixed(1) };
    };

    
    const buildViewBins = useCallback((rows, xCol, yCol, aggregation, nBins, sharedDomain = null) => {
        if (!rows.length || !xCol) return [];
        
        const xValues = [];
        for (let i = 0; i < rows.length; i++) {
            const val = parseRowValue(rows[i], xCol);
            if (val != null) xValues.push(val);
        }
        
        if (!xValues.length) return [];
        
        const xMin = sharedDomain?.min ?? Math.min(...xValues);
        const xMax = sharedDomain?.max ?? Math.max(...xValues);
        if (xMin === xMax) return [];
        
        const binWidth = (xMax - xMin) / nBins;
        const bins = Array.from({ length: nBins }, (_, i) => {
            const start = xMin + i * binWidth;
            const end = i === nBins - 1 ? xMax : xMin + (i + 1) * binWidth;
            return { binStart: start, binEnd: end, binMiddle: parseFloat(((start + end) / 2).toFixed(4)), yVals: [], count: 0 };
        });
        
        for (let i = 0; i < rows.length; i++) {
            const xVal = parseRowValue(rows[i], xCol);
            if (xVal == null) continue;
            let idx = Math.floor((xVal - xMin) / binWidth);
            if (idx >= nBins) idx = nBins - 1;
            if (idx < 0) continue;
            bins[idx].count++;
            if (yCol) {
                const yVal = parseRowValue(rows[i], yCol);
                if (yVal != null) bins[idx].yVals.push(yVal);
            }
        }
        
        for (let i = 0; i < bins.length; i++) {
            const bin = bins[i];
            let yValue;
            if (!yCol || aggregation === 'frequency') yValue = bin.count;
            else if (aggregation === 'sum') yValue = bin.yVals.length ? bin.yVals.reduce((a, b) => a + b, 0) : null;
            else yValue = bin.yVals.length ? bin.yVals.reduce((a, b) => a + b, 0) / bin.yVals.length : null;
            bins[i] = { binStart: bin.binStart, binEnd: bin.binEnd, binMiddle: bin.binMiddle, value: yValue, count: bin.count };
        }
        
        return bins;
    }, [parseRowValue]);

    const withProductDistribution = useMemo(() =>
        buildViewBins(filteredWithProductData, separateColumn, separateYAxisColumn, yAggregation, binCount),
        [filteredWithProductData, separateColumn, separateYAxisColumn, yAggregation, binCount]);

    const withoutProductDistribution = useMemo(() =>
        buildViewBins(filteredWithoutProductData, separateColumn, separateYAxisColumn, yAggregation, binCount),
        [filteredWithoutProductData, separateColumn, separateYAxisColumn, yAggregation, binCount]);

    const singleDistribution = useMemo(() => {
        const data = singleViewType === 'withProduct' ? filteredWithProductData : filteredWithoutProductData;
        return buildViewBins(data, singleColumn, singleYAxisColumn, yAggregation, binCount);
    }, [filteredWithProductData, filteredWithoutProductData, singleColumn, singleYAxisColumn, singleViewType, yAggregation, binCount]);

    const combinedChartData = useMemo(() => selectedColumns.map(column => {
        const xValues = allDatasets.flatMap(dataset =>
            (dataset.data || [])
                .map(row => parseRowValue(row, column))
                .filter(value => value != null)
        );
        if (xValues.length === 0) return { column, bins: [], domain: null };

        let min = d3.min(xValues);
        let max = d3.max(xValues);
        if (min === max) {
            const padding = columnDateTimeMap[column]
                ? 24 * 60 * 60 * 1000
                : Math.max(Math.abs(min) * 0.05, 1);
            min -= padding;
            max += padding;
        }
        const domain = { min, max };
        const datasetBins = allDatasets.map(dataset =>
            buildViewBins(
                dataset.data || [],
                column,
                yAxisColumn,
                yAggregation,
                binCount,
                domain,
            )
        );
        const bins = Array.from({ length: binCount }, (_, binIndex) => {
            const firstBin = datasetBins.find(datasetData => datasetData.length)?.[binIndex];
            const bin = {
                binStart: firstBin?.binStart,
                binEnd: firstBin?.binEnd,
                binMiddle: firstBin?.binMiddle,
            };
            datasetBins.forEach((datasetData, datasetIndex) => {
                const datasetBin = datasetData[binIndex];
                bin[`value_dataset${datasetIndex}`] = datasetBin?.value ?? null;
                bin[`count_dataset${datasetIndex}`] = datasetBin?.count ?? 0;
            });
            return bin;
        });

        return { column, bins, domain };
    }), [
        selectedColumns,
        allDatasets,
        parseRowValue,
        columnDateTimeMap,
        yAxisColumn,
        yAggregation,
        binCount,
        buildViewBins,
    ]);

    
    const getDefaultYLabel = (yCol, agg) => {
        if (!yCol) return 'Frequency (count)';
        if (agg === 'frequency') return 'Frequency (count)';
        if (agg === 'sum') return `Sum of ${yCol}`;
        return `Mean of ${yCol}`;
    };

    const getDefaultYAxisTitle = (yCol, agg) => {
        if (!yCol || agg === 'frequency') return 'Frequency (count)';
        return agg === 'sum' ? 'Sum' : 'Mean';
    };

    const formatDateValue = (value, includeTime = false) => {
        if (value == null || value === '' || Number.isNaN(value)) return value;
        const date = new Date(value);
        if (isNaN(date.getTime())) return value;
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        if (includeTime && (date.getHours() || date.getMinutes() || date.getSeconds())) {
            options.hour = '2-digit';
            options.minute = '2-digit';
            options.second = '2-digit';
        }
        return date.toLocaleString('en-US', options);
    };

    const isDateChartValue = (column) => Boolean(column && columnDateTimeMap?.[column]);

    
    const WatermarkContent = () => (
        <div style={{
            position: 'absolute', top: isMobile ? '5px' : '0px', right: isMobile ? '10px' : '50px',
            display: 'flex', alignItems: 'center', gap: isMobile ? '6px' : '10px',
            background: 'rgba(255,255,255,0.95)', padding: isMobile ? '4px 8px' : '6px 14px',
            borderRadius: '4px', border: '1px solid rgba(0,0,0,0.1)',
            fontSize: isMobile ? '8px' : '10px', color: '#666', fontFamily: 'Arial, sans-serif',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)', zIndex: 1000, pointerEvents: 'none'
        }}>
            <div style={{ width: isMobile ? '24px' : '34px', height: isMobile ? '24px' : '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <img src={logo} alt="Abhitech Logo" style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: '50%', boxShadow: '0 1px 2px rgba(0,0,0,0.2)' }} />
            </div>
            <div>
                <div style={{ fontSize: isMobile ? '7px' : '10px', lineHeight: '1' }}>Powered by</div>
                <div style={{ fontSize: isMobile ? '8px' : '12px', fontWeight: 'bold', color: '#1976d2', lineHeight: '1.1' }}>Abhitech's AbhiStat</div>
            </div>
        </div>
    );

    
    const downloadChartAsPNG = (chartRef, title) => {
        if (!chartRef?.current) return;
        const svgElements = Array.from(chartRef.current.querySelectorAll('svg'));
        if (!svgElements.length) return;
        const scaleFactor = 2;
        const headerHeight = 56;
        const footerHeight = 40;
        const renderSvg = (svgElement) => new Promise(resolve => {
            const rect = svgElement.getBoundingClientRect();
            const svgClone = svgElement.cloneNode(true);
            const svgData = new XMLSerializer().serializeToString(svgClone);
            const img = new Image();
            img.onload = () => resolve({ img, width: rect.width, height: rect.height });
            img.onerror = () => resolve(null);
            img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
        });
        const convertImageToDataURL = (imgSrc) => new Promise(resolve => {
            const img = new Image(); img.crossOrigin = 'anonymous';
            img.onload = () => { const c = document.createElement('canvas'); const cx = c.getContext('2d'); c.width = img.width; c.height = img.height; cx.drawImage(img, 0, 0); resolve(c.toDataURL('image/png')); };
            img.onerror = () => resolve(null); img.src = imgSrc;
        });
        Promise.all([
            Promise.all(svgElements.map(renderSvg)),
            convertImageToDataURL(logo),
        ]).then(([renderedCharts, logoDataURL]) => {
            if (renderedCharts.some(chart => !chart)) {
                console.error('Could not render all distribution charts for download.');
                return;
            }
            const chartWidth = renderedCharts.reduce((total, chart) => total + chart.width, 0);
            const chartHeight = Math.max(...renderedCharts.map(chart => chart.height));
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            canvas.width = chartWidth * scaleFactor;
            canvas.height = (chartHeight + headerHeight + footerHeight) * scaleFactor;
            {
                ctx.fillStyle = '#fff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                const maxTitleWidth = canvas.width - 32 * scaleFactor;
                ctx.fillStyle = '#111827';
                ctx.font = `bold ${16 * scaleFactor}px Arial`;
                ctx.textAlign = 'center';
                const titleLines = [];
                let currentLine = '';
                String(title || 'Distribution Curve').split(/\s+/).forEach(word => {
                    const candidate = currentLine ? `${currentLine} ${word}` : word;
                    if (currentLine && ctx.measureText(candidate).width > maxTitleWidth && titleLines.length === 0) {
                        titleLines.push(currentLine);
                        currentLine = word;
                    } else {
                        currentLine = candidate;
                    }
                });
                if (currentLine) titleLines.push(currentLine);
                if (titleLines.length > 2) {
                    titleLines.splice(1, titleLines.length - 1, titleLines.slice(1).join(' '));
                }
                const titleStartY = titleLines.length > 1 ? 21 : 32;
                titleLines.forEach((line, index) => {
                    ctx.fillText(
                        line,
                        canvas.width / 2,
                        (titleStartY + index * 20) * scaleFactor,
                        maxTitleWidth,
                    );
                });

                let chartOffsetX = 0;
                renderedCharts.forEach(chart => {
                    ctx.drawImage(
                        chart.img,
                        chartOffsetX,
                        headerHeight * scaleFactor,
                        chart.width * scaleFactor,
                        chart.height * scaleFactor,
                    );
                    chartOffsetX += chart.width * scaleFactor;
                });

                const footerY = (headerHeight + chartHeight) * scaleFactor;
                ctx.strokeStyle = '#E2E8F0';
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
                    ctx.fillStyle = '#666';
                    ctx.font = `${10 * scaleFactor}px Arial`;
                    ctx.textAlign = 'left';
                    ctx.fillText('Powered by', 44 * scaleFactor, footerY + 17 * scaleFactor);
                    ctx.fillStyle = '#1976d2';
                    ctx.font = `bold ${11 * scaleFactor}px Arial`;
                    ctx.fillText("Abhitech's AbhiStat", 44 * scaleFactor, footerY + 30 * scaleFactor);
                    const dl = document.createElement('a');
                    dl.download = `${generateFileName(title)}.png`;
                    dl.href = canvas.toDataURL('image/png');
                    dl.click();
                };
                if (!logoDataURL) {
                    download(null);
                    return;
                }
                const logoImage = new Image();
                logoImage.onload = () => download(logoImage);
                logoImage.onerror = () => download(null);
                logoImage.src = logoDataURL;
            }
        });
    };

    const exportPage = async (format) => {
        setExportMenuAnchor(null);
        if (!pageRef.current) return;
        const o1 = showSummaryCards; const o2 = showInsights;
        setIsExportingPage(true);
        setExportPageError("");
        setShowSummaryCards(true); setShowInsights(true);
        try {
            await new Promise(r => setTimeout(r, 400));
            const element = pageRef.current;
            const canvas = await html2canvas(element, { useCORS: true, backgroundColor: '#fff', scale: 2, logging: false, windowWidth: element.scrollWidth, windowHeight: element.scrollHeight });
            await downloadCanvas(canvas, `${generateFileName('DistributionCurve_Page')}.${format}`, format);
        } catch (error) {
            console.error(`Could not export page as ${format.toUpperCase()}:`, error);
            setExportPageError(`Could not export as ${format.toUpperCase()}. Please try again.`);
        } finally {
            setShowSummaryCards(o1);
            setShowInsights(o2);
            setIsExportingPage(false);
        }
    };

    
    const combinedStats = useMemo(() => {
        if (selectedColumns.length === 0) return null;
        const firstColumn = selectedColumns[0];
        if (columnDateTimeMap[firstColumn]) return null;
        const allData = allDatasets.flatMap(d => d.data || []);
        const values = allData
            .map(row => parseRowValue(row, firstColumn))
            .filter(v => v != null && !isNaN(v));
        if (values.length === 0) return null;
        return {
            count: values.length,
            mean: d3.mean(values).toFixed(2),
            std: d3.deviation(values).toFixed(2),
            skewness: (() => {
                if (values.length < 3) return null;
                const m = d3.mean(values); const s = d3.deviation(values);
                const sk = values.reduce((sum, val) => sum + Math.pow((val - m) / s, 3), 0) / values.length;
                return { value: sk.toFixed(3), interpretation: Math.abs(sk) < 0.5 ? 'Symmetric' : sk > 0 ? 'Right-skewed' : 'Left-skewed' };
            })(),
            kurtosis: (() => {
                if (values.length < 4) return null;
                const m = d3.mean(values); const s = d3.deviation(values);
                const ku = values.reduce((sum, val) => sum + Math.pow((val - m) / s, 4), 0) / values.length - 3;
                return { value: ku.toFixed(3), interpretation: Math.abs(ku) < 0.5 ? 'Normal' : ku > 0 ? 'Heavy-tailed' : 'Light-tailed' };
            })(),
            outliers: (() => {
                if (values.length < 4) return [];
                const q1 = d3.quantile(values, 0.25); const q3 = d3.quantile(values, 0.75);
                const iqr = q3 - q1;
                return values.filter(v => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr);
            })(),
            quality: assessDataQuality(allData, firstColumn),
        };
    }, [selectedColumns, filteredWithProductData, filteredWithoutProductData]);

    const SummaryCards = () => (
        <Card sx={{ mb: 3, borderRadius: 2, boxShadow: 2 }}>
            <Box sx={{ p: 2, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: showSummaryCards ? '1px solid' : 'none', borderColor: 'divider', '&:hover': { bgcolor: 'action.hover' } }} onClick={() => setShowSummaryCards(!showSummaryCards)}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><AnalyticsIcon color="primary" /><Typography variant="h6" sx={{ fontWeight: 500, color: 'primary.main' }}>Distribution Summary</Typography></Box>
                <IconButton size="small" sx={{ transform: showSummaryCards ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.3s ease' }}><ExpandMoreIcon /></IconButton>
            </Box>
            <Collapse in={showSummaryCards} timeout={300}>
                <CardContent sx={{ p: 3 }}>
                    <Grid container spacing={2}>
                        {[
                            { label: 'Total Data Points', value: combinedStats?.count || 0, sub: allDatasets.map((d, i) => `${d.name}: ${d.data?.length || 0} rows`).join(' | '), icon: <AnalyticsIcon sx={{ mr: 1, fontSize: 20 }} />, bg: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
                            { label: 'Distribution Shape', value: combinedStats?.skewness?.interpretation?.split('-')[0] || 'N/A', sub: `${combinedStats?.skewness?.value || 'N/A'} skewness`, icon: <TrendingUpIcon sx={{ mr: 1, fontSize: 20 }} />, bg: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
                            { label: 'Tail Behavior', value: combinedStats?.kurtosis?.interpretation?.split('-')[0] || 'N/A', sub: `${combinedStats?.kurtosis?.value || 'N/A'} kurtosis`, icon: <BarChartIcon sx={{ mr: 1, fontSize: 20 }} />, bg: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' },
                            { label: 'Data Quality', value: combinedStats?.quality?.score || 'N/A', sub: `${combinedStats?.quality?.quality || 'N/A'} quality score`, icon: <InfoIcon sx={{ mr: 1, fontSize: 20 }} />, bg: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' },
                        ].map((card, i) => (
                            <Grid item xs={12} sm={6} md={3} key={i}>
                                <Card sx={{ height: '100%', background: card.bg, color: 'white' }}>
                                    <CardContent sx={{ p: 2 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>{card.icon}<Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{card.label}</Typography></Box>
                                        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>{card.value}</Typography>
                                        <Typography variant="caption" sx={{ opacity: 0.8 }}>{card.sub}</Typography>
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
        const allOutliers = detectOutliers(
            allDatasets.flatMap(d => d.data || []),
            separateColumn
        );

        return (
            <Card sx={{ mb: 3, borderRadius: 2, boxShadow: 2, border: '1px solid', borderColor: 'primary.light' }}>
                <Box sx={{
                    p: 2, cursor: 'pointer', display: 'flex', alignItems: 'center',
                    justifyContent: 'space-between',
                    borderBottom: showInsights ? '1px solid' : 'none',
                    borderColor: 'divider', '&:hover': { bgcolor: 'action.hover' }
                }} onClick={() => setShowInsights(!showInsights)}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <AnalyticsIcon color="primary" />
                        <Typography variant="h6" sx={{ fontWeight: 500, color: 'primary.main' }}>
                            Distribution Analysis
                        </Typography>
                    </Box>
                    <IconButton size="small" sx={{
                        transform: showInsights ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.3s ease'
                    }}>
                        <ExpandMoreIcon />
                    </IconButton>
                </Box>

                <Collapse in={showInsights} timeout={300}>
                    <CardContent sx={{ p: 3 }}>
                        <Grid container spacing={3}>
                            {allDatasets.map((dataset, index) => {
                                const color = DATASET_COLORS[index % DATASET_COLORS.length];
                                const stats = calculateDistributionStats(dataset.data || [], separateColumn);
                                const skewness = calculateSkewness(dataset.data || [], separateColumn);
                                const quality = assessDataQuality(dataset.data || [], separateColumn);

                                return (
                                    <Grid item xs={12} md={6} key={index}>
                                        <Typography variant="subtitle2" sx={{
                                            fontWeight: 600, mb: 2,
                                            color: color.area
                                        }}>
                                            {getDatasetLabel(dataset)} Analysis
                                        </Typography>
                                        <List dense>
                                            <ListItem>
                                                <ListItemIcon>
                                                    <TrendingUpIcon sx={{ color: color.area }} />
                                                </ListItemIcon>
                                                <ListItemText
                                                    primary="Mean"
                                                    secondary={stats?.mean || 'N/A'}
                                                />
                                            </ListItem>
                                            <ListItem>
                                                <ListItemIcon>
                                                    <BarChartIcon sx={{ color: color.area }} />
                                                </ListItemIcon>
                                                <ListItemText
                                                    primary="Standard Deviation"
                                                    secondary={stats?.std || 'N/A'}
                                                />
                                            </ListItem>
                                            <ListItem>
                                                <ListItemIcon>
                                                    <InfoIcon sx={{ color: color.area }} />
                                                </ListItemIcon>
                                                <ListItemText
                                                    primary="Skewness"
                                                    secondary={skewness
                                                        ? `${skewness.value} (${skewness.interpretation})`
                                                        : 'N/A'}
                                                />
                                            </ListItem>
                                            <ListItem>
                                                <ListItemIcon>
                                                    <AnalyticsIcon sx={{ color: color.area }} />
                                                </ListItemIcon>
                                                <ListItemText
                                                    primary="Data Quality"
                                                    secondary={quality
                                                        ? `${quality.quality} (${quality.score}/100)`
                                                        : 'N/A'}
                                                />
                                            </ListItem>
                                        </List>
                                    </Grid>
                                );
                            })}
                        </Grid>

                        {allOutliers.length > 0 && (
                            <Box sx={{ mt: 2, p: 2, bgcolor: 'warning.light', borderRadius: 1 }}>
                                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'warning.dark' }}>
                                    ⚠️ Outlier Detection
                                </Typography>
                                <Typography variant="body2" sx={{ color: 'warning.dark' }}>
                                    {allOutliers.length} outliers detected using IQR method (1.5 × IQR threshold)
                                </Typography>
                            </Box>
                        )}
                    </CardContent>
                </Collapse>
            </Card>
        );
    };

    
    const [draftSettings, setDraftSettings] = useState(null);
    const resetSettingsDraft = () => {
        setDraftSettings({
            showGrid, showStatistics, showOutliers, showDataPoints, areaOpacity, binCount,
            combinedLegendLabels: { ...combinedLegendLabels }, combinedXAxisLabel, combinedYAxisLabel,
            combinedXAxisMin, combinedXAxisMax, combinedYAxisMin, combinedYAxisMax,
            combinedDatasetColors: { ...combinedDatasetColors },
            singleLegendLabel, singleXAxisLabel, singleYAxisLabel, singleXAxisMin, singleXAxisMax, singleYAxisMin, singleYAxisMax,
            separateLegendLabels: { ...separateLegendLabels }, separateXAxisLabel, separateYAxisLabel,
            separateXAxisMin, separateXAxisMax, separateYAxisMin, separateYAxisMax,
        });
    };

    const openSettingsModal = () => {
        resetSettingsDraft();
        setSettingsModalOpen(true);
    };
    const handleSettingsModalClose = () => { setSettingsModalOpen(false); setDraftSettings(null); };
    const handleSettingsSave = () => {
        if (!draftSettings) return;
        setShowGrid(draftSettings.showGrid); setShowDataPoints(draftSettings.showDataPoints);
        setAreaOpacity(draftSettings.areaOpacity); setBinCount(draftSettings.binCount);
        setCombinedLegendLabels({ ...draftSettings.combinedLegendLabels });
        setCombinedXAxisLabel(draftSettings.combinedXAxisLabel); setCombinedYAxisLabel(draftSettings.combinedYAxisLabel);
        setCombinedXAxisMin(draftSettings.combinedXAxisMin); setCombinedXAxisMax(draftSettings.combinedXAxisMax);
        setCombinedYAxisMin(draftSettings.combinedYAxisMin); setCombinedYAxisMax(draftSettings.combinedYAxisMax);
        setCombinedDatasetColors({ ...draftSettings.combinedDatasetColors });
        setSingleLegendLabel(draftSettings.singleLegendLabel);
        setSingleXAxisLabel(draftSettings.singleXAxisLabel); setSingleYAxisLabel(draftSettings.singleYAxisLabel);
        setSingleXAxisMin(draftSettings.singleXAxisMin); setSingleXAxisMax(draftSettings.singleXAxisMax);
        setSingleYAxisMin(draftSettings.singleYAxisMin); setSingleYAxisMax(draftSettings.singleYAxisMax);
        setSeparateLegendLabels({ ...draftSettings.separateLegendLabels });
        setSeparateXAxisLabel(draftSettings.separateXAxisLabel); setSeparateYAxisLabel(draftSettings.separateYAxisLabel);
        setSeparateXAxisMin(draftSettings.separateXAxisMin); setSeparateXAxisMax(draftSettings.separateXAxisMax);
        setSeparateYAxisMin(draftSettings.separateYAxisMin); setSeparateYAxisMax(draftSettings.separateYAxisMax);
        setSettingsModalOpen(false); setDraftSettings(null);
    };

    
    const CombinedAxisSelectionCard = () => {
            const yCol = viewMode === 'combined' ? yAxisColumn : separateYAxisColumn;
            const setYCol = viewMode === 'combined' ? setYAxisColumn : setSeparateYAxisColumn;
        
        return (
            <Card sx={{ mb: 3, borderRadius: 2, boxShadow: 1, border: '1px solid', borderColor: 'primary.light' }}>
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: 'primary.main' }}>Axis Configuration</Typography>
                    
                    <Grid container spacing={3}>
                        {/* X-Axis Selection Section */}
                        <Grid item xs={12} md={6}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5, color: 'secondary.main' }}>X-Axis (Independent Variable)</Typography>
                            
                            {viewMode === 'combined' && (
                                <Autocomplete
                                    multiple
                                    options={availableColumns}
                                    value={selectedColumns}
                                    onChange={(event, newValue) => setSelectedColumns(newValue)}
                                    renderInput={(params) => <TextField {...params} label="Select X-axis columns to compare" placeholder="Select columns..." size="small" />}
                                    renderTags={(value, getTagProps) =>
                                        value.map((option, index) => (
                                            <Chip 
                                                key={option}
                                                label={option} 
                                                {...getTagProps({ index })} 
                                                size="small"
                                                sx={{ bgcolor: columnColorMap[option]?.with || '#1D4ED8', color: 'white', fontWeight: 'bold' }} 
                                            />
                                        ))
                                    }
                                    size="small"
                                />
                            )}
                            
                            
                            
                            {viewMode === 'separate' && (
                                <Autocomplete 
                                    options={availableColumns} 
                                    value={separateColumn} 
                                    onChange={(e, v) => setSeparateColumn(v || '')} 
                                    renderInput={(params) => <TextField {...params} label="X-Axis Column" size="small" />} 
                                />
                            )}
                        </Grid>
                        
                        <Grid item xs={12} md={6}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5, color: 'secondary.main' }}>Y-Axis (Dependent Variable / Aggregation)</Typography>
                            
                            <Grid container spacing={2}>
                                <Grid item xs={12} sm={6}>
                                    <Autocomplete
                                        options={['', ...availableColumns]}
                                        value={yCol}
                                        onChange={(e, v) => setYCol(v || '')}
                                        renderInput={(params) => <TextField {...params} label="Select Y-axis column" placeholder="Default: Frequency count" size="small" />}
                                        getOptionLabel={(o) => o === '' ? 'Frequency (count)' : o}
                                        size="small"
                                    />
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <ToggleButtonGroup 
                                        value={yAggregation} 
                                        exclusive 
                                        onChange={(e, v) => {
                                            if (!v) return;
                                            setYAggregation(v);
                                            setShowNumberOfPoints(false);
                                        }}
                                        fullWidth 
                                        size="small"
                                        disabled={!yCol}
                                    >
                                        <ToggleButton value="mean">Mean</ToggleButton>
                                        <ToggleButton value="sum">Sum</ToggleButton>
                                        <ToggleButton value="frequency">Count</ToggleButton>
                                    </ToggleButtonGroup>
                                </Grid>
                            </Grid>
                            
                            {yCol && (
                                <Alert severity="success" sx={{ mt: 1, py: 0.5 }}>
                                    <Typography variant="caption">Plotting <strong>{yAggregation}</strong> of <strong>{yCol}</strong> per X bin</Typography>
                                </Alert>
                            )}
                        </Grid>
                    </Grid>
                </CardContent>
            </Card>
        );
    };

    
    const ColorLegendBlock = () => (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
            <Box sx={{ mb: 1, width: '100%' }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    Datasets
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {allDatasets.map((dataset, index) => {
                        const colorValue = getDatasetColor(dataset, index);
                        const displayLabel = getDatasetLabel(dataset);
                        return (
                            <Box
                                key={dataset.name}
                                onClick={() => toggleDataset(dataset.name)}
                                sx={{
                                    display: 'flex', alignItems: 'center', gap: 0.75,
                                    bgcolor: isDatasetHidden(dataset.name) ? 'grey.200' : 'grey.100',
                                    px: 1.5, py: 0.75, borderRadius: 2,
                                    border: '1px solid',
                                    borderColor: isDatasetHidden(dataset.name) ? 'grey.400' : 'grey.300',
                                    cursor: 'pointer',
                                    opacity: isDatasetHidden(dataset.name) ? 0.5 : 1,
                                    transition: 'all 0.2s ease',
                                    userSelect: 'none',
                                    '&:hover': {
                                        borderColor: colorValue,
                                        bgcolor: `${colorValue}11`
                                    }
                                }}
                                title={isDatasetHidden(dataset.name) ? 'Click to show' : 'Click to hide'}
                            >
                                <Box sx={{
                                    width: 13, height: 13, borderRadius: '50%',
                                    bgcolor: isDatasetHidden(dataset.name) ? 'grey.400' : colorValue,
                                    flexShrink: 0,
                                    transition: 'background-color 0.2s ease'
                                }} />
                                <Box onClick={e => e.stopPropagation()}>
                                    <EditableLabel
                                        value={displayLabel}
                                        color={isDatasetHidden(dataset.name) ? '#999' : colorValue}
                                        onChange={(newName) => {
                                            setDatasetLabels(prev => ({
                                                ...prev,
                                                [dataset.name]: newName
                                            }));
                                        }}
                                    />
                                </Box>
                                {isDatasetHidden(dataset.name) && (
                                    <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: '0.65rem' }}>
                                        hidden
                                    </Typography>
                                )}
                            </Box>
                        );
                    })}
                </Box>
            </Box>
        </Box>
    );

    
    const renderCombinedChart = () => {
        if (selectedColumns.length === 0) {
            return <Alert severity="info" sx={{ width: '100%' }}>Please select at least one column to display the combined chart.</Alert>;
        }
        const yDomain = combinedYAxisMin !== '' || combinedYAxisMax !== ''
            ? [
                combinedYAxisMin !== '' && Number.isFinite(Number(combinedYAxisMin))
                    ? Number(combinedYAxisMin)
                    : 'auto',
                combinedYAxisMax !== '' && Number.isFinite(Number(combinedYAxisMax))
                    ? Number(combinedYAxisMax)
                    : 'auto',
            ]
            : ['auto', 'auto'];
        const defaultYLabel = getDefaultYLabel(yAxisColumn, yAggregation);
        const combinedYAxisIsDate = isDateChartValue(yAxisColumn);
        const getAxisBound = (value) =>
            value !== '' && Number.isFinite(Number(value)) ? Number(value) : 'auto';

        return (
            <Card sx={{ mb: chartOnly ? 0 : 4, borderRadius: 2, boxShadow: chartOnly ? 0 : 2 }}>
                <CardContent sx={{ p: chartOnly ? 0 : { xs: 2, md: 4 } }}>
                    {!chartOnly && <Box sx={{ mb: 2 }}>
                        <Alert severity="info" sx={{ display: "flex", alignItems: "center", gap: 1, borderRadius: 2 }}>
                            <PanToolIcon fontSize="small" />
                            <Typography variant="body2">
                                Each dataset is shown with its own unique color.
                                {yAxisColumn ? ` Y-axis: ${defaultYLabel}.` : ' Y-axis: frequency count.'}
                                {` Showing ${allDatasets.length} dataset${allDatasets.length > 1 ? 's' : ''}: ${allDatasets.map(d => d.name).join(', ')}.`}
                            </Typography>
                        </Alert>
                    </Box>}

                    {!chartOnly && <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2, gap: 1, flexWrap: 'wrap' }}>
                        <MuiTooltip title="Chart Settings">
                            <Button variant="outlined" color="primary" onClick={openSettingsModal} startIcon={<SettingsIcon />} size="small" sx={{ textTransform: 'none', height: 32 }}>Settings</Button>
                        </MuiTooltip>
                        <SaveVisualizationButton elementId="visualization-content" fileNamePrefix="distribution_curve" />
                        <MuiTooltip title="Download as PNG">
                            <Button variant="outlined" color="primary" onClick={() => downloadChartAsPNG(combinedChartRef, 'Combined Distribution')} startIcon={<DownloadIcon />} size="small" sx={{ textTransform: 'none', height: 32 }}>Download PNG</Button>
                        </MuiTooltip>
                    </Box>}

                    {!chartOnly && <ColorLegendBlock />}

                    {!chartOnly && <Box sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        mb: 1
                    }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            Distribution by variable
                        </Typography>
                        <Box sx={{
                            display: 'flex', alignItems: 'center', gap: 1,
                            background: 'rgba(255,255,255,0.95)',
                            padding: '4px 12px',
                            borderRadius: '6px',
                            border: '1px solid rgba(0,0,0,0.1)',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                        }}>
                            <img src={logo} alt="Abhitech Logo" style={{
                                width: '28px', height: '28px',
                                objectFit: 'contain', borderRadius: '50%'
                            }} />
                            <Box>
                                <div style={{ fontSize: '9px', color: '#666', lineHeight: 1 }}>Powered by</div>
                                <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#1976d2', lineHeight: 1.2 }}>
                                    Abhitech's AbhiStat
                                </div>
                            </Box>
                        </Box>
                    </Box>}

                    <Box
                        ref={combinedChartRef}
                        className="abhitech-plot-area"
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: chartOnly
                                ? combinedChartData.length <= 1
                                    ? "minmax(0, 1fr)"
                                    : {
                                        xs: "minmax(0, 1fr)",
                                        md: "repeat(2, minmax(0, 1fr))",
                                    }
                                : `repeat(${combinedChartData.length}, minmax(300px, 1fr))`,
                            gap: 2,
                            width: '100%',
                            overflowX: chartOnly ? 'visible' : 'auto',
                            pb: 1,
                        }}
                    >
                        {combinedChartData.map(({ column, bins, domain }) => {
                            if (!bins.length || !domain) {
                                return (
                                    <Card key={column} variant="outlined" sx={{ minWidth: 0, p: 2 }}>
                                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                                            {column}
                                        </Typography>
                                        <Alert severity="info">No numeric data available for this variable.</Alert>
                                    </Card>
                                );
                            }

                            const xDomain = combinedXAxisMin !== '' || combinedXAxisMax !== ''
                                ? [getAxisBound(combinedXAxisMin), getAxisBound(combinedXAxisMax)]
                                : [domain.min, domain.max];
                            const series = [];
                            allDatasets.forEach((dataset, datasetIndex) => {
                                const colorValue =
                                    combinedDatasetColors[dataset.name] ||
                                    getDatasetColor(dataset, datasetIndex);
                                series.push(
                                    <Area
                                        key={`${column}-${dataset.name}-area`}
                                        yAxisId="left"
                                        type="monotone"
                                        dataKey={`value_dataset${datasetIndex}`}
                                        stroke={colorValue}
                                        strokeWidth={2.5}
                                        fill={colorValue}
                                        fillOpacity={areaOpacity}
                                        name={getDatasetLabel(dataset)}
                                        dot={showDataPoints ? { r: 3, fill: colorValue, stroke: '#fff', strokeWidth: 1 } : false}
                                        hide={!showAreaChart || isDatasetHidden(dataset.name)}
                                        connectNulls
                                    />
                                );
                                if (showNumberOfPoints) {
                                    series.push(
                                        <Bar
                                            key={`${column}-${dataset.name}-count`}
                                            yAxisId="right"
                                            dataKey={`count_dataset${datasetIndex}`}
                                            fill={colorValue}
                                            fillOpacity={0.65}
                                            name={`Count — ${getDatasetLabel(dataset)}`}
                                            barSize={6}
                                            radius={[2, 2, 0, 0]}
                                            hide={isDatasetHidden(dataset.name)}
                                        />
                                    );
                                }
                            });
                            const formatColumnXAxisValue = (value, includeTime = false) => {
                                if (columnDateTimeMap[column]) {
                                    return formatDateValue(value, includeTime);
                                }
                                if (value === null || value === undefined || value === '') return value;
                                const numericValue = Number(value);
                                return Number.isFinite(numericValue) ? numericValue.toFixed(2) : value;
                            };

                            return (
                                <Card key={column} variant="outlined" sx={{ minWidth: 0, p: 1.5 }}>
                                    <Typography
                                        variant="subtitle2"
                                        title={column}
                                        sx={{
                                            fontWeight: 700,
                                            mb: 1,
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            whiteSpace: 'nowrap',
                                        }}
                                    >
                                        {column}
                                    </Typography>
                                    <Box
                                        data-ai-analysis-image="distribution-curve"
                                        sx={{
                                            width: '100%',
                                            height: chartOnly ? 340 : isMobile ? 300 : isTablet ? 340 : 380,
                                        }}
                                    >
                                        <ResponsiveContainer width="100%" height="100%">
                                            <ComposedChart
                                                data={bins}
                                                margin={{
                                                    top: 10,
                                                    right: isMobile ? 18 : 28,
                                                    left: isMobile ? 0 : 8,
                                                    bottom: 76,
                                                }}
                                            >
                                                {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />}
                                                <XAxis
                                                    dataKey="binMiddle"
                                                    label={{
                                                        value: combinedXAxisLabel || column,
                                                        position: 'insideBottom',
                                                        offset: -8,
                                                        style: { fontSize: isMobile ? '10px' : '11px', fill: '#555' },
                                                    }}
                                                    domain={xDomain}
                                                    type="number"
                                                    minTickGap={isMobile ? 16 : 5}
                                                    tick={{ fontSize: isMobile ? 9 : 10 }}
                                                    tickFormatter={formatColumnXAxisValue}
                                                />
                                                <YAxis
                                                    yAxisId="left"
                                                    label={{
                                                        value: combinedYAxisLabel || getDefaultYAxisTitle(yAxisColumn, yAggregation),
                                                        angle: -90,
                                                        position: 'insideLeft',
                                                        offset: 8,
                                                        style: { fontSize: isMobile ? '10px' : '11px', fill: '#555' },
                                                    }}
                                                    domain={yDomain}
                                                    tick={{ fontSize: isMobile ? 9 : 10 }}
                                                    tickFormatter={combinedYAxisIsDate ? formatDateValue : undefined}
                                                />
                                                {showNumberOfPoints && (
                                                    <YAxis
                                                        yAxisId="right"
                                                        orientation="right"
                                                        tick={{ fontSize: isMobile ? 9 : 10 }}
                                                    />
                                                )}
                                                <Tooltip
                                                    formatter={(value, name) => {
                                                        if (combinedYAxisIsDate && typeof value === 'number') {
                                                            return [formatDateValue(value, true), name];
                                                        }
                                                        return [typeof value === 'number' ? value.toFixed(3) : value, name];
                                                    }}
                                                    labelFormatter={(label) =>
                                                        `${combinedXAxisLabel || column}: ${formatColumnXAxisValue(label, true)}`
                                                    }
                                                />
                                                <Legend wrapperStyle={{ fontSize: isMobile ? '10px' : '11px', paddingTop: 8 }} />
                                                {series}
                                            </ComposedChart>
                                        </ResponsiveContainer>
                                    </Box>
                                </Card>
                            );
                        })}
                    </Box>
                </CardContent>
            </Card>
        );
    };

    
    const renderDistributionChart = (
        data, title, areaColor, barColor, chartRef,
        legendLabel = 'Value', xAxisLabel = null, yAxisLabel = '',
        xMin = '', xMax = '', yMin = '', yMax = '', activeYCol = '', activeXCol = '',
        fitYAxisToPeak = false, areaFillColor = areaColor
    ) => {
        if (!data || data.length === 0) {
            return <Alert severity="info" sx={{ width: '100%', mx: { xs: 1, sm: 0 } }}>No data available for visualization</Alert>;
        }
        const effectiveXAxisLabel = xAxisLabel || (viewMode === 'separate' ? separateColumn : singleColumn);
        const effectiveYAxisLabel = yAxisLabel || getDefaultYAxisTitle(activeYCol, yAggregation);
        const getAxisBound = (value) => {
            if (value === '') return 'auto';
            const parsedValue = Number.parseFloat(value);
            return Number.isFinite(parsedValue) ? parsedValue : 'auto';
        };
        const xAxisDomain = xMin !== '' || xMax !== ''
            ? [getAxisBound(xMin), getAxisBound(xMax)]
            : ['auto', 'auto'];
        const finiteValues = data
            .map((point) => point.value)
            .filter((value) => typeof value === 'number' && Number.isFinite(value));
        const finiteCounts = data
            .map((point) => point.count)
            .filter((value) => typeof value === 'number' && Number.isFinite(value));
        const dataMinValue = finiteValues.length ? Math.min(...finiteValues) : null;
        const dataMaxValue = finiteValues.length ? Math.max(...finiteValues) : null;
        const countMaxValue = finiteCounts.length ? Math.max(...finiteCounts) : null;
        const fitYMin = dataMinValue == null ? 'auto' : Math.min(0, dataMinValue);
        const fitYMax = dataMaxValue == null
            ? 'auto'
            : (dataMaxValue === fitYMin ? dataMaxValue + 1 : dataMaxValue);
        const yAxisDomain = [
            yMin !== '' ? getAxisBound(yMin) : (fitYAxisToPeak ? fitYMin : 'auto'),
            fitYAxisToPeak ? fitYMax : (yMax !== '' ? getAxisBound(yMax) : 'auto'),
        ];
        const countAxisDomain = fitYAxisToPeak && countMaxValue != null && countMaxValue > 0
            ? [0, countMaxValue]
            : ['auto', 'auto'];
        const yAxisTicks = fitYAxisToPeak && typeof yAxisDomain[0] === 'number' && typeof yAxisDomain[1] === 'number'
            ? buildNiceAxisTicks(yAxisDomain[0], yAxisDomain[1])
            : undefined;
        const countAxisTicks = fitYAxisToPeak && typeof countAxisDomain[0] === 'number' && typeof countAxisDomain[1] === 'number'
            ? buildNiceAxisTicks(countAxisDomain[0], countAxisDomain[1])
            : undefined;
        const formatYAxisTick = (value) => Number(value.toPrecision(4)).toLocaleString(undefined, { maximumSignificantDigits: 4 });
        const showCountBars = showNumberOfPoints;
        const chartRightMargin = isMobile ? 55 : 70;
        const activeXAxisIsDate = Boolean(activeXCol && columnDateTimeMap[activeXCol]);
        const activeYAxisIsDate = Boolean(activeYCol && columnDateTimeMap[activeYCol]);

        return (
            <Card sx={{ mb: 4, borderRadius: 2, boxShadow: 2 }}>
                <CardContent sx={{ p: { xs: 2, md: 4 } }}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2, flexWrap: "wrap", gap: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            {/* Colored swatch next to title for instant recognition */}
                            <Box sx={{ width: 18, height: 18, borderRadius: '50%', bgcolor: areaColor, flexShrink: 0, boxShadow: `0 0 0 3px ${areaColor}33` }} />
                            <Typography variant="h6" sx={{ fontWeight: 700, color: areaColor, fontSize: { xs: "1rem", md: "1.2rem" } }}>{title}</Typography>
                        </Box>
                        <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
                            <SaveVisualizationButton elementId="visualization-content" fileNamePrefix="distribution_curve" />
                            <MuiTooltip title="Download as PNG">
                                <Button variant="outlined" color="primary" onClick={() => downloadChartAsPNG(chartRef, title)} startIcon={<DownloadIcon />} size="small" sx={{ textTransform: 'none', height: 32 }}>Download PNG</Button>
                            </MuiTooltip>
                        </Box>
                    </Box>

                    <Box sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        mb: 1
                    }}>
                        <Box sx={{
                            display: 'flex', alignItems: 'center', gap: 1,
                            background: 'rgba(255,255,255,0.95)',
                            padding: '4px 12px',
                            borderRadius: '6px',
                            border: '1px solid rgba(0,0,0,0.1)',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                        }}>
                            <img src={logo} alt="Abhitech Logo" style={{
                                width: '28px', height: '28px',
                                objectFit: 'contain', borderRadius: '50%'
                            }} />
                            <Box>
                                <div style={{ fontSize: '9px', color: '#666', lineHeight: 1 }}>Powered by</div>
                                <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#1976d2', lineHeight: 1.2 }}>
                                    Abhitech's AbhiStat
                                </div>
                            </Box>
                        </Box>
                    </Box>

                    <div
                        ref={chartRef}
                        data-ai-analysis-image="distribution-curve"
                        className="abhitech-plot-area"
                        style={{ width: '100%', height: isMobile ? 280 : isTablet ? 320 : 370, position: 'relative', borderRadius: 14, background: 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%)', border: '1px solid #E8EDF5', padding: 8, boxSizing: 'border-box' }}
                    >
                        <ResponsiveContainer width="100%" height="100%" key={`dist-${xMin}-${xMax}-${yMin}-${yMax}-${activeYCol}-${yAggregation}`}>
                            <ComposedChart data={data} margin={{ top: 10, right: chartRightMargin, left: isMobile ? 10 : 20, bottom: isMobile ? 50 : 40 }}>
                                {showGrid && <CartesianGrid strokeDasharray="3 5" stroke="#DCE5F0" vertical={false} />}
                                <XAxis dataKey="binMiddle"
                                    label={{ value: effectiveXAxisLabel, position: 'insideBottom', offset: isMobile ? -30 : -20, style: { fontSize: isMobile ? '12px' : '13px', fill: '#555' } }}
                                    minTickGap={isMobile ? 16 : 5} tick={{ fontSize: isMobile ? 10 : 12, fill: '#475569' }} axisLine={{ stroke: '#CBD5E1' }} tickLine={{ stroke: '#CBD5E1' }} domain={xAxisDomain} type="number"
                                    tickFormatter={activeXAxisIsDate ? formatDateValue : undefined} />
                                <YAxis yAxisId="left"
                                    label={{ value: effectiveYAxisLabel, angle: -90, position: 'insideLeft', offset: 15, style: { fontSize: isMobile ? '12px' : '13px', fill: '#334155', fontWeight: 600 } }}
                                    tick={{ fontSize: isMobile ? 10 : 12, fill: '#475569' }} axisLine={{ stroke: '#CBD5E1' }} tickLine={false} domain={yAxisDomain} ticks={yAxisTicks}
                                    allowDataOverflow={fitYAxisToPeak}
                                    tickFormatter={activeYAxisIsDate ? formatDateValue : (fitYAxisToPeak ? formatYAxisTick : undefined)} />
                                {showCountBars && (
                                    <YAxis yAxisId="right" orientation="right"
                                        label={{ value: 'Count', angle: 90, position: 'insideRight', offset: 20, style: { fontSize: isMobile ? '12px' : '13px', fill: '#334155', fontWeight: 600 } }}
                                        tick={{ fontSize: isMobile ? 10 : 12, fill: '#475569' }} axisLine={{ stroke: '#CBD5E1' }} tickLine={false} domain={countAxisDomain} ticks={countAxisTicks}
                                        allowDataOverflow={fitYAxisToPeak} tickFormatter={fitYAxisToPeak ? formatYAxisTick : undefined} />
                                )}
                                <Tooltip
                                    formatter={(value, name, item) => {
                                        if (name === 'Count') return [value, 'Count'];
                                        if (activeYAxisIsDate && typeof value === 'number') return [formatDateValue(value, true), legendLabel];
                                        return [typeof value === 'number' ? value.toFixed(3) : value, legendLabel];
                                    }}
                                    labelFormatter={(label) => `${effectiveXAxisLabel}: ${activeXAxisIsDate ? formatDateValue(label, true) : label}`}
                                    contentStyle={{ fontSize: isMobile ? '12px' : '13px', borderRadius: 10, border: '1px solid #E2E8F0', boxShadow: '0 8px 24px rgba(15, 23, 42, .12)' }}
                                />
                                <Legend verticalAlign="top" height={36} align="left" wrapperStyle={{ fontSize: isMobile ? '12px' : '13px' }} />
                                {/* Solid filled area — no dashes */}
                                <Area yAxisId="left" type="monotone" dataKey="value"
                                    stroke={areaColor} strokeWidth={3}
                                    fill={areaFillColor} fillOpacity={areaOpacity}
                                    name={legendLabel}
                                    dot={showDataPoints ? { r: 3.5, fill: areaColor, stroke: '#fff', strokeWidth: 1.5 } : false}
                                    hide={!showAreaChart} connectNulls
                                />
                                {/* Bar with its complementary color for contrast */}
                                {showCountBars && (
                                    <Bar yAxisId="right" dataKey="count"
                                        fill={barColor} fillOpacity={0.8}
                                        name="Count" radius={[3, 3, 0, 0]}
                                    />
                                )}
                            </ComposedChart>
                        </ResponsiveContainer>
                        
                    </div>
                </CardContent>
            </Card>
        );
    };

    
    const renderSeparateCharts = () => {
        const sharedXValues = [];
        allDatasets.forEach((dataset) => {
            (dataset.data || []).forEach((row) => {
                const value = parseRowValue(row, separateColumn);
                if (value != null) sharedXValues.push(value);
            });
        });
        const sharedXDomain = sharedXValues.length
            ? {
                  min: Math.min(...sharedXValues),
                  max: Math.max(...sharedXValues),
              }
            : null;

        return (
            <Grid container spacing={{ xs: 1, sm: 2, md: 3 }}>
                {allDatasets.map((dataset, index) => {
                    const colors = DATASET_COLORS[index % DATASET_COLORS.length];
                    const datasetKey = dataset.name || `dataset${index}`;
                    const customColor = separateDatasetColors[datasetKey];
                    const areaColor = customColor || colors.area;
                    const barColor = customColor
                        ? lightenHexColor(customColor)
                        : colors.bar;
                    const chartRef = index === 0 ? withProductChartRef 
                                : index === 1 ? withoutProductChartRef 
                                : { current: null };

                    const filteredData = filterColumn
                        ? (dataset.data || []).filter(row => {
                            const raw = row?.[filterColumn];
                            if (raw == null) return false;
                            const v = parseValue(raw, columnIsDateTime);
                            if (v == null) return false;
                            const minVal = columnIsDateTime
                                ? (filterMin ? parseDateTimeFromInput(filterMin) : null)
                                : (filterMin !== '' ? Number.parseFloat(filterMin) : null);
                            const maxVal = columnIsDateTime
                                ? (filterMax ? parseDateTimeFromInput(filterMax) : null)
                                : (filterMax !== '' ? Number.parseFloat(filterMax) : null);
                            if (minVal != null && v < minVal) return false;
                            if (maxVal != null && v > maxVal) return false;
                            return true;
                        })
                        : (dataset.data || []);

                    const distribution = buildViewBins(
                        filteredData,
                        separateColumn,
                        separateYAxisColumn,
                        yAggregation,
                        binCount,
                        sharedXDomain
                    );

                    const allValues = filteredData
                        .map(row => parseRowValue(row, separateColumn))
                        .filter(v => v != null);

                    const globalMinMax = allValues.length
                        ? { min: Math.min(...allValues), max: Math.max(...allValues) }
                        : { min: 0, max: 0 };

                    if (isDatasetHidden(dataset.name)) {
                        return (
                            <Grid item xs={12} lg={6} key={index}>
                                <Box sx={{
                                    p: 3, border: '2px dashed', borderColor: 'grey.300',
                                    borderRadius: 2, textAlign: 'center', color: 'text.disabled'
                                }}>
                                    <Typography variant="body2">
                                        {getDatasetLabel(dataset)} is hidden
                                    </Typography>
                                    <Button
                                        size="small"
                                        onClick={() => toggleDataset(dataset.name)}
                                        sx={{ mt: 1, textTransform: 'none' }}
                                    >
                                        Show
                                    </Button>
                                </Box>
                            </Grid>
                        );
                    }

                    return (
                        <Grid item xs={12} lg={allDatasets.length === 1 ? 12 : 6} key={index}>
                            <AxisControlPanel
                                title={dataset.name}
                                columnName={separateColumn}
                                xLabel={separateXAxisLabel} setXLabel={setSeparateXAxisLabel}
                                yLabel={separateYAxisLabel} setYLabel={setSeparateYAxisLabel}
                                xMin={separateXAxisMin} setXMin={setSeparateXAxisMin}
                                xMax={separateXAxisMax} setXMax={setSeparateXAxisMax}
                                yMin={separateYAxisMin} setYMin={setSeparateYAxisMin}
                                yMax={separateYAxisMax} setYMax={setSeparateYAxisMax}
                                dataMin={globalMinMax.min} dataMax={globalMinMax.max}
                                fitYAxisToPeak
                                chartColor={areaColor}
                                setChartColor={(color) =>
                                    setSeparateDatasetColors((prev) => ({
                                        ...prev,
                                        [datasetKey]: color,
                                    }))
                                }
                            />
                            {renderDistributionChart(
                                distribution,
                                `${getDatasetLabel(dataset)} Distribution`,
                                areaColor,
                                barColor,
                                chartRef,
                                getDatasetLabel(dataset),
                                separateXAxisLabel,
                                separateYAxisLabel,
                                separateXAxisMin,
                                separateXAxisMax,
                                separateYAxisMin,
                                separateYAxisMax,
                                separateYAxisColumn,
                                separateColumn,
                                true,
                                customColor
                                    ? lightenHexColor(areaColor, 0.84)
                                    : areaColor
                            )}
                        </Grid>
                    );
                })}
            </Grid>
        );
    };

    
    const renderSingleChart = () => {
        const isWithProduct = singleViewType === 'withProduct';
        const title = `${isWithProduct ? 'With Product' : 'Without Product'} Distribution`;
        const areaColor = isWithProduct ? SINGLE_COLORS.withProduct.area : SINGLE_COLORS.withoutProduct.area;
        const barColor = isWithProduct ? SINGLE_COLORS.withProduct.bar : SINGLE_COLORS.withoutProduct.bar;
        const chartRef = isWithProduct ? withProductChartRef : withoutProductChartRef;
        const data = isWithProduct ? filteredWithProductData : filteredWithoutProductData;
        const values = data.map(row => parseRowValue(row, singleColumn)).filter(v => v != null);
        const globalMinMax = values.length ? { min: Math.min(...values), max: Math.max(...values) } : { min: 0, max: 0 };

        return (
            <>
                <AxisControlPanel title="Single View"
                    columnName={singleColumn}
                    xLabel={singleXAxisLabel} setXLabel={setSingleXAxisLabel}
                    yLabel={singleYAxisLabel} setYLabel={setSingleYAxisLabel}
                    xMin={singleXAxisMin} setXMin={setSingleXAxisMin}
                    xMax={singleXAxisMax} setXMax={setSingleXAxisMax}
                    yMin={singleYAxisMin} setYMin={setSingleYAxisMin}
                    yMax={singleYAxisMax} setYMax={setSingleYAxisMax}
                    dataMin={globalMinMax.min} dataMax={globalMinMax.max} />
                {renderDistributionChart(
                    singleDistribution, title,
                    areaColor, barColor, chartRef,
                    singleLegendLabel, singleXAxisLabel, singleYAxisLabel,
                    singleXAxisMin, singleXAxisMax, singleYAxisMin, singleYAxisMax,
                    singleYAxisColumn, singleColumn
                )}
            </>
        );
    };

    if (chartOnly) {
        return (
            <Box sx={{ width: "100%" }}>
                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                        alignItems: "center",
                        gap: 1.5,
                        mb: 2,
                    }}
                >
                    <Autocomplete
                        options={[
                            "",
                            ...availableColumns.filter(
                                (column) => column !== chartColumns[0],
                            ),
                        ]}
                        value={yAxisColumn}
                        onChange={(event, value) => setYAxisColumn(value || "")}
                        getOptionLabel={(option) =>
                            option === "" ? "Frequency (count)" : option
                        }
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                label="Y-axis column"
                                size="small"
                            />
                        )}
                        size="small"
                    />
                    <ToggleButtonGroup
                        value={yAggregation}
                        exclusive
                        onChange={(event, value) => {
                            if (value) {
                                setYAggregation(value);
                                setShowNumberOfPoints(false);
                            }
                        }}
                        fullWidth
                        size="small"
                        disabled={!yAxisColumn}
                        aria-label="Y-axis aggregation"
                    >
                        <ToggleButton value="mean">Mean</ToggleButton>
                        <ToggleButton value="sum">Sum</ToggleButton>
                        <ToggleButton value="frequency">Count</ToggleButton>
                    </ToggleButtonGroup>
                </Box>
                <Box
                    data-ai-analysis-image="distribution-curve"
                    sx={{ width: "100%", minHeight: 340 }}
                >
                    {renderCombinedChart()}
                </Box>
            </Box>
        );
    }

    
    return (
        <Box sx={{ ...ui.page, p: { xs: 1.5, sm: 2.5, md: 3 } }}>
            <ChartSettingsModal
                open={settingsModalOpen}
                onClose={handleSettingsModalClose}
                onApply={handleSettingsSave}
                onReset={resetSettingsDraft}
                draftSettings={draftSettings}
                setDraftSettings={setDraftSettings}
                colorPairs={allDatasets.map((dataset, index) => {
                    const datasetKey = dataset.name || `dataset${index}`;
                    return {
                        key: datasetKey,
                        label: dataset.name || `Dataset ${index + 1}`,
                        value: draftSettings?.combinedDatasetColors?.[datasetKey] || combinedDatasetColors[datasetKey] || DATASET_COLORS[index % DATASET_COLORS.length].area,
                        onChange: (color) => setDraftSettings(ds => ({
                            ...ds,
                            combinedDatasetColors: {
                                ...ds?.combinedDatasetColors,
                                [datasetKey]: color,
                            }
                        }))
                    };
                })}
                colorOptions={DEFAULT_COMBINED_COLOR_OPTIONS}
            />

            
            <Card
                elevation={0}
                sx={{
                    ...ui.surface,
                    mb: 2.5,
                    position: 'relative',
                    overflow: 'hidden',
                }}
            >
                <Box
                    sx={{
                        position: 'absolute',
                        width: 240,
                        height: 240,
                        borderRadius: '50%',
                        bgcolor: '#EEF4FF',
                        right: -85,
                        top: -135,
                        pointerEvents: 'none',
                    }}
                />
                <Box
                    sx={{
                        position: 'absolute',
                        width: 100,
                        height: 100,
                        borderRadius: '50%',
                        bgcolor: '#F5F3FF',
                        right: 120,
                        bottom: -75,
                        pointerEvents: 'none',
                    }}
                />

                <CardContent
                    sx={{
                        p: { xs: 2, md: 2.75 },
                        '&:last-child': { pb: { xs: 2, md: 2.75 } },
                        position: 'relative',
                    }}
                >
                    <Box
                        sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: { xs: 'flex-start', md: 'center' },
                            flexDirection: { xs: 'column', md: 'row' },
                            gap: 2,
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Box
                                sx={{
                                    width: 48,
                                    height: 48,
                                    borderRadius: 2.5,
                                    display: 'grid',
                                    placeItems: 'center',
                                    bgcolor: '#172B4D',
                                    color: '#FFFFFF',
                                    flexShrink: 0,
                                    boxShadow: '0 8px 20px rgba(23,43,77,.18)',
                                }}
                            >
                                <BarChartIcon />
                            </Box>

                            <Box>
                                <Typography
                                    variant="h5"
                                    sx={{
                                        fontWeight: 850,
                                        color: '#0F172A',
                                        letterSpacing: '-0.025em',
                                        fontSize: { xs: '1.25rem', md: '1.55rem' },
                                    }}
                                >
                                    Distribution Curve
                                </Typography>
                                <Typography variant="body2" sx={{ color: '#475569', mt: 0.3, maxWidth: 680 }}>
                                    Explore variable distributions across datasets, compare patterns, and tune the visualization without losing analytical context.
                                </Typography>
                            </Box>
                        </Box>

                        <Box
                            sx={{
                                display: 'flex',
                                gap: 1,
                                flexWrap: 'wrap',
                                width: { xs: '100%', md: 'auto' },
                            }}
                        >
                            <Button
                                variant="outlined"
                                startIcon={<SettingsIcon />}
                                onClick={openSettingsModal}
                                sx={{
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    bgcolor: '#FFFFFF',
                                    borderColor: '#D8E0EC',
                                    color: '#334155',
                                }}
                            >
                                Chart Settings
                            </Button>
                            <Button
                                variant="contained"
                                startIcon={<DownloadIcon />}
                                onClick={(event) => setExportMenuAnchor(event.currentTarget)}
                                disabled={isExportingPage}
                                aria-haspopup="menu"
                                sx={{
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    boxShadow: 'none',
                                    bgcolor: '#172B4D',
                                    '&:hover': { bgcolor: '#223A61', boxShadow: 'none' },
                                }}
                            >
                                {isExportingPage ? 'Exporting…' : 'Export Page'}
                            </Button>
                            <Menu
                                anchorEl={exportMenuAnchor}
                                open={Boolean(exportMenuAnchor)}
                                onClose={() => setExportMenuAnchor(null)}
                            >
                                <MenuItem onClick={() => exportPage('png')}>PNG image</MenuItem>
                                <MenuItem onClick={() => exportPage('pdf')}>PDF document</MenuItem>
                            </Menu>
                        </Box>
                        {exportPageError && (
                            <Alert severity="error" sx={{ mt: 1 }} data-html2canvas-ignore>
                                {exportPageError}
                            </Alert>
                        )}
                    </Box>

                    <Box
                        sx={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 1,
                            mt: 2.25,
                        }}
                    >
                        <Chip
                            size="small"
                            label={`${allDatasets.length} dataset${allDatasets.length === 1 ? '' : 's'}`}
                            sx={{ bgcolor: '#F1F5F9', color: '#334155', fontWeight: 700 }}
                        />
                        <Chip
                            size="small"
                            label={`${selectedColumns.length} X variable${selectedColumns.length === 1 ? '' : 's'} selected`}
                            sx={{ bgcolor: '#EFF6FF', color: '#1D4ED8', fontWeight: 700 }}
                        />
                        <Chip
                            size="small"
                            label={`${binCount} bins`}
                            sx={{ bgcolor: '#F5F3FF', color: '#7C3AED', fontWeight: 700 }}
                        />
                        {filterColumn && (
                            <Chip
                                size="small"
                                label={`Filtered by ${filterColumn}`}
                                sx={{ bgcolor: '#ECFDF5', color: '#047857', fontWeight: 700 }}
                            />
                        )}
                    </Box>
                </CardContent>
            </Card>

            
            <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
                <Grid item xs={12} lg={3}>
                    <Card elevation={0} sx={{ ...ui.surface, height: '100%' }}>
                        <CardContent sx={{ p: 2.25, '&:last-child': { pb: 2.25 } }}>
                            <Typography sx={ui.eyebrow}>Layout</Typography>
                            <Typography variant="subtitle1" sx={{ ...ui.sectionTitle, mt: 0.35, mb: 1.5 }}>
                                View Mode
                            </Typography>

                            <ToggleButtonGroup
                                value={viewMode}
                                exclusive
                                onChange={(e, newMode) => newMode && setViewMode(newMode)}
                                fullWidth
                                size="small"
                                sx={{
                                    bgcolor: '#F8FAFC',
                                    p: 0.4,
                                    borderRadius: 2,
                                    '& .MuiToggleButton-root': {
                                        border: 0,
                                        borderRadius: '7px !important',
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        color: '#475569',
                                        py: 0.8,
                                    },
                                    '& .Mui-selected': {
                                        bgcolor: '#FFFFFF !important',
                                        color: '#172B4D !important',
                                        boxShadow: '0 2px 8px rgba(15,23,42,.08)',
                                    },
                                }}
                            >
                                <ToggleButton value="combined">Combined</ToggleButton>
                                <ToggleButton value="separate">Separate</ToggleButton>
                            </ToggleButtonGroup>

                            <Typography variant="caption" sx={{ display: 'block', color: '#94A3B8', mt: 1.25, lineHeight: 1.45 }}>
                                {viewMode === 'combined'
                                    ? 'Overlay selected variables and datasets in one analytical view.'
                                    : 'Inspect each dataset in its own chart for cleaner comparison.'}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>

                <Grid item xs={12} lg={9}>
                    <Box
                        sx={{
                            '& > .MuiCard-root': {
                                mb: '0 !important',
                                height: '100%',
                                borderRadius: '12px !important',
                                border: '1px solid #E5EAF2 !important',
                                boxShadow: '0 8px 28px rgba(15,23,42,.055) !important',
                            },
                            height: '100%',
                        }}
                    >
                        <CombinedAxisSelectionCard />
                    </Box>
                </Grid>
            </Grid>

            
            <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
                <Grid item xs={12} lg={7}>
                    <Card elevation={0} sx={{ ...ui.surface, height: '100%' }}>
                        <CardContent sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, mb: 2 }}>
                                <Box>
                                    <Typography sx={ui.eyebrow}>Visualization</Typography>
                                    <Typography variant="subtitle1" sx={{ ...ui.sectionTitle, mt: 0.35 }}>
                                        Distribution Settings
                                    </Typography>
                                </Box>
                                <Chip
                                    size="small"
                                    label={`${binCount} bins`}
                                    sx={{ bgcolor: '#F5F3FF', color: '#7C3AED', fontWeight: 750 }}
                                />
                            </Box>

                            <Grid container spacing={2.5} alignItems="center">
                                <Grid item xs={12} md={6}>
                                    <Box sx={{ px: 0.5 }}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                                            <Typography variant="body2" sx={{ color: '#334155', fontWeight: 650 }}>
                                                Histogram resolution
                                            </Typography>
                                            <Typography variant="body2" sx={{ color: '#172B4D', fontWeight: 800 }}>
                                                {binCount}
                                            </Typography>
                                        </Box>
                                        <Slider
                                            value={binCount}
                                            onChange={(e, val) => setBinCount(val)}
                                            min={5}
                                            max={50}
                                            step={1}
                                            valueLabelDisplay="auto"
                                            marks={[
                                                { value: 5, label: '5' },
                                                { value: 20, label: '20' },
                                                { value: 35, label: '35' },
                                                { value: 50, label: '50' },
                                            ]}
                                            sx={{ color: '#1D4ED8' }}
                                        />
                                    </Box>
                                </Grid>

                                <Grid item xs={12} md={6}>
                                    <Grid container spacing={1}>
                                        {[
                                            ['Area chart', showAreaChart, setShowAreaChart],
                                            ['Count bars', showNumberOfPoints, setShowNumberOfPoints],
                                            ['Data points', showDataPoints, setShowDataPoints],
                                            ['Grid lines', showGrid, setShowGrid],
                                        ].map(([label, checked, setter]) => (
                                            <Grid item xs={6} key={label}>
                                                <Box
                                                    sx={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        gap: 1,
                                                        px: 1.25,
                                                        py: 0.55,
                                                        borderRadius: 2,
                                                        border: '1px solid #E8EDF5',
                                                        bgcolor: checked ? '#F8FBFF' : '#FAFBFD',
                                                    }}
                                                >
                                                    <Typography variant="caption" sx={{ color: '#334155', fontWeight: 650 }}>
                                                        {label}
                                                    </Typography>
                                                    <Switch
                                                        size="small"
                                                        checked={checked}
                                                        onChange={(e) => setter(e.target.checked)}
                                                    />
                                                </Box>
                                            </Grid>
                                        ))}
                                    </Grid>
                                </Grid>
                            </Grid>
                        </CardContent>
                    </Card>
                </Grid>

                <Grid item xs={12} lg={5}>
                    <Card elevation={0} sx={{ ...ui.surface, height: '100%' }}>
                        <CardContent sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                                <Box>
                                    <Typography sx={ui.eyebrow}>Scope</Typography>
                                    <Typography variant="subtitle1" sx={{ ...ui.sectionTitle, mt: 0.35 }}>
                                        Data Filter
                                    </Typography>
                                </Box>
                                {filterColumn && (
                                    <Button
                                        onClick={resetLocalFilter}
                                        size="small"
                                        sx={{ textTransform: 'none', fontWeight: 700, minWidth: 0 }}
                                    >
                                        Clear
                                    </Button>
                                )}
                            </Box>

                            <Autocomplete
                                options={availableColumns}
                                value={filterColumn}
                                onChange={(event, newValue) => setFilterColumn(newValue || '')}
                                renderInput={(params) => (
                                    <TextField
                                        {...params}
                                        label="Filter column"
                                        placeholder="Choose a variable"
                                        fullWidth
                                        size="small"
                                    />
                                )}
                                disableClearable={false}
                                size="small"
                                sx={{ mb: 1.5 }}
                            />

                            <Grid container spacing={1.25}>
                                <Grid item xs={6}>
                                    <TextField
                                        type={columnIsDateTime ? 'datetime-local' : 'number'}
                                        label={columnIsDateTime ? 'Minimum time' : 'Minimum'}
                                        value={filterMin}
                                        onChange={(e) => setFilterMin(e.target.value)}
                                        disabled={!filterColumn}
                                        fullWidth
                                        size="small"
                                        InputLabelProps={columnIsDateTime ? { shrink: true } : undefined}
                                    />
                                </Grid>
                                <Grid item xs={6}>
                                    <TextField
                                        type={columnIsDateTime ? 'datetime-local' : 'number'}
                                        label={columnIsDateTime ? 'Maximum time' : 'Maximum'}
                                        value={filterMax}
                                        onChange={(e) => setFilterMax(e.target.value)}
                                        disabled={!filterColumn}
                                        fullWidth
                                        size="small"
                                        InputLabelProps={columnIsDateTime ? { shrink: true } : undefined}
                                    />
                                </Grid>
                            </Grid>

                            {!filterColumn && (
                                <Typography variant="caption" sx={{ color: '#94A3B8', display: 'block', mt: 1.2 }}>
                                    Choose a column to constrain the rows used by the distribution analysis.
                                </Typography>
                            )}
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            
            <div ref={pageRef} id="visualization-content">
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: { xs: 'flex-start', sm: 'center' },
                        flexDirection: { xs: 'column', sm: 'row' },
                        gap: 1,
                        mb: 1.5,
                        px: 0.25,
                    }}
                >
                    <Box>
                        <Typography sx={ui.eyebrow}>Analysis Output</Typography>
                        <Typography variant="h6" sx={{ ...ui.sectionTitle, mt: 0.2 }}>
                            {viewMode === 'combined' ? 'Combined Distribution' : 'Dataset Distributions'}
                        </Typography>
                    </Box>
                    <Typography variant="caption" sx={{ color: '#94A3B8' }}>
                        {allDatasets.reduce((sum, d) => sum + (d.data?.length || 0), 0).toLocaleString()} filtered rows available
                    </Typography>
                </Box>

                <Box
                    sx={{
                        '& > .MuiCard-root': {
                            border: '1px solid #E5EAF2',
                            borderRadius: '12px',
                            boxShadow: '0 8px 28px rgba(15,23,42,.055)',
                            backgroundImage: 'none',
                        },
                    }}
                >
                    {viewMode === 'combined' && renderCombinedChart()}
                    {viewMode === 'separate' && renderSeparateCharts()}

                    {viewMode === 'combined' && selectedColumns.length > 0 && <SummaryCards />}
                    {viewMode === 'separate' && <InsightsPanel />}
                </Box>
            </div>
        </Box>
    );
};

export default DistributionCurveTab;