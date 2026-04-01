/**
 * Favorite Fruits Survey - D3 Chart
 * 
 * Demonstrates D3.js concepts:
 * - Data-driven visualization
 * - Sorting with state management
 * - Enter/Update/Exit pattern for dynamic data changes
 * - Smooth transitions and animations
 * - Key functions for element identity persistence
 */

// ===========================================
// WAIT FOR PAGE TO LOAD
// ===========================================

/**
 * Wait for a container to have a valid width, then run initialization
 * This solves timing issues where containers might not be laid out yet
 */
function waitForContainersAndInit(callback, maxAttempts = 10, attempt = 0) {
    const containers = [
        document.getElementById('chart'),
        document.getElementById('donutChart'),
        document.getElementById('bubbleChart')
    ];
    
    const hasWidths = containers.every(c => c && c.offsetWidth > 0);
    
    if (hasWidths) {
        console.log('✓ All containers have valid widths');
        callback();
    } else if (attempt < maxAttempts) {
        console.log('⏳ Waiting for containers to layout... (attempt', attempt + 1 + '/' + maxAttempts + ')');
        setTimeout(() => {
            waitForContainersAndInit(callback, maxAttempts, attempt + 1);
        }, 50);
    } else {
        console.warn('⚠️ Containers still don\'t have width, proceeding anyway...');
        callback();
    }
}

/**
 * Initialize all charts and controls
 * Runs after DOM is fully loaded and DOM-ready state is confirmed
 */
function initializeAllCharts() {
    try {
        console.log('\n' + '='.repeat(50));
        console.log('🚀 INITIALIZATION SEQUENCE START');
        console.log('='.repeat(50));
        console.log('\nInitialization Order:');
        console.log('  1️⃣  setupChart() → bar chart SVG + scales');
        console.log('  2️⃣  initDonutChart() → donut chart SVG + initial render');
        console.log('  3️⃣  initBubbleChart() → bubble chart SVG + initial render');
        console.log('  4️⃣  setupSortButtons() + setupToggleButton() → attach event listeners');
        console.log('\nData Flow during interactions:');
        console.log('  User clicks button → currentSort/showTopFour state changes');
        console.log('  → setupSortButtons()/setupToggleButton() calls updateAllCharts()');
        console.log('  → updateAllCharts() calls getDisplayedData()');
        console.log('  → ALL THREE charts get same data → synchronized render');
        console.log('='.repeat(50) + '\n');
        
        // Step 1: Initialize bar chart
        console.log('Step 1: Bar Chart');
        setupChart();
        
        // Step 2: Initialize donut chart
        console.log('\nStep 2: Donut Chart');
        initDonutChart();
        
        // Step 3: Initialize bubble chart
        console.log('\nStep 3: Bubble Chart');
        initBubbleChart();
        
        // Step 4: Setup buttons
        console.log('\nStep 4: Controls');
        setupSortButtons();
        setupToggleButton();
        
        console.log('\n' + '='.repeat(50));
        console.log('✅ ALL CHARTS INITIALIZED SUCCESSFULLY');
        console.log('='.repeat(50) + '\n');
        
    } catch (error) {
        console.error('\n❌ INITIALIZATION FAILED:');
        console.error('Error:', error.message);
        console.error('Stack:', error.stack);
        // Re-throw so we can see it in console
        throw error;
    }
}

// Wait for DOM to be fully loaded before initializing
document.addEventListener('DOMContentLoaded', function() {
    console.log('✓ DOM Content Loaded');
    console.log('✓ D3 version:', d3.version);
    
    // Wait for containers to be laid out and have valid widths
    waitForContainersAndInit(initializeAllCharts);
});

// ===========================================
// FRUIT SURVEY DATA
// ===========================================

const fruitData = [
    { fruit: "Mango", votes: 42, color: "#f4a261" },
    { fruit: "Strawberry", votes: 35, color: "#e63946" },
    { fruit: "Blueberry", votes: 28, color: "#457b9d" },
    { fruit: "Kiwi", votes: 22, color: "#2a9d8f" },
    { fruit: "Orange", votes: 31, color: "#ff9f1c" },
    { fruit: "Grapes", votes: 26, color: "#6a4c93" }
];

console.log('✓ Fruit data loaded:', fruitData.map(d => d.fruit));

// ===========================================
// FRUIT EMOJI MAPPING
// ===========================================
// Maps fruit names to emoji for visual recognition in bubble chart
const fruitEmojiMap = {
    "Mango": "🥭",
    "Strawberry": "🍓",
    "Blueberry": "🫐",
    "Kiwi": "🥝",
    "Orange": "🍊",
    "Grapes": "🍇"
};

// ===========================================
// STATE VARIABLES
// ===========================================

let currentSort = "name";   // "name" or "votes"
let showTopFour = false;    // Filter state

// ===========================================
// GLOBAL TOOLTIP (shared across functions)
// ===========================================

const tooltip = document.createElement('div');
tooltip.className = 'tooltip';
tooltip.innerHTML = `
    <div style="font-weight: bold;"><span class="tooltip-fruit"></span></div>
    <div><span class="tooltip-votes"></span></div>
`;
document.body.appendChild(tooltip);

/**
 * Position tooltip near cursor, preventing off-screen overflow
 */
function moveTooltip(event) {
    let left = event.clientX + 10;
    let top = event.clientY - 35;
    
    if (left + 160 > window.innerWidth) {
        left = window.innerWidth - 170;
    }
    if (top < 0) {
        top = event.clientY + 10;
    }
    
    tooltip.style.left = left + 'px';
    tooltip.style.top = top + 'px';
}

// ===========================================
// LINKED HIGHLIGHTING (Coordinated Views)
// ===========================================

/**
 * Highlight a fruit across all three visualizations simultaneously
 * 
 * When the user hovers over any fruit in any chart,
 * this function highlights the same fruit in all three charts:
 * - Bar chart: keep matching bar bright, fade others
 * - Donut chart: keep matching slice bright, fade others
 * - Bubble chart: keep matching circle bright, fade others
 * 
 * This demonstrates the power of coordinated multiple views:
 * - User can explore relationships between representations
 * - Same data shown three different ways, all synchronized
 * - Non-hovered marks fade (fadeOpacity = 0.25) but remain visible
 * 
 * Parameters:
 * - fruitName: Name of fruit to highlight (e.g., "Mango")
 */
function highlightFruit(fruitName) {
    const fadeOpacity = 0.25;  // Non-hovered marks fade to 25% opacity
    const duration = 150;       // Smooth 150ms transition
    
    // ===== HIGHLIGHT IN BAR CHART =====
    if (window.chartComponents) {
        const { innerGroup } = window.chartComponents;
        
        // Fade all bars except the hovered one
        innerGroup.selectAll('.bar')
            .transition()
            .duration(duration)
            .attr('opacity', d => d.fruit === fruitName ? 1 : fadeOpacity);
        
        // Also fade labels for consistency
        innerGroup.selectAll('.bar-label')
            .transition()
            .duration(duration)
            .attr('opacity', d => d.fruit === fruitName ? 1 : fadeOpacity);
    }
    
    // ===== HIGHLIGHT IN DONUT CHART =====
    if (window.donutChartComponents) {
        const { donutGroup } = window.donutChartComponents;
        
        // Fade all slices except the hovered one
        donutGroup.selectAll('.donut-slice')
            .transition()
            .duration(duration)
            .style('opacity', d => d.data.fruit === fruitName ? 1 : fadeOpacity);
    }
    
    // ===== HIGHLIGHT IN BUBBLE CHART =====
    if (window.bubbleChartComponents) {
        const { plotGroup } = window.bubbleChartComponents;
        
        // Fade all bubble nodes except the hovered one
        plotGroup.selectAll('.bubble-node')
            .transition()
            .duration(duration)
            .style('opacity', d => d.data.fruit === fruitName ? 1 : fadeOpacity);
    }
}

/**
 * Clear highlighting and restore normal opacity across all charts
 * 
 * Called when user moves mouse away from any fruit
 * Restores all marks in all three charts to full opacity (1.0)
 * Smooth transition makes the un-fade feel seamless
 */
function clearHighlight() {
    const duration = 150;  // Same duration as highlighting for consistency
    
    // ===== CLEAR BAR CHART HIGHLIGHT =====
    if (window.chartComponents) {
        const { innerGroup } = window.chartComponents;
        
        innerGroup.selectAll('.bar')
            .transition()
            .duration(duration)
            .attr('opacity', 1);
        
        innerGroup.selectAll('.bar-label')
            .transition()
            .duration(duration)
            .attr('opacity', 1);
    }
    
    // ===== CLEAR DONUT CHART HIGHLIGHT =====
    if (window.donutChartComponents) {
        const { donutGroup } = window.donutChartComponents;
        
        donutGroup.selectAll('.donut-slice')
            .transition()
            .duration(duration)
            .style('opacity', 1);
    }
    
    // ===== CLEAR BUBBLE CHART HIGHLIGHT =====
    if (window.bubbleChartComponents) {
        const { plotGroup } = window.bubbleChartComponents;
        
        plotGroup.selectAll('.bubble-node')
            .transition()
            .duration(duration)
            .style('opacity', 1);
    }
}

// ===========================================
// SHARED APPLICATION STATE & DATA MANAGEMENT
// ===========================================

/**
 * Get the currently displayed dataset based on UI state
 * 
 * This is the **single source of truth** for what data should be shown
 * across all three visualizations.
 * 
 * Applied transformations:
 * 1. Filter to top 4 fruits by votes (if showTopFour enabled)
 * 2. Sort by current sort mode (name or votes)
 * 
 * Returns: Array of fruit objects with current sort/filter applied
 * 
 * Usage:
 * - Called by updateAllCharts() to get data for all three charts
 * - Ensures all visualizations show the same dataset
 * - Changes to currentSort or showTopFour require calling updateAllCharts()
 */
function getDisplayedData() {
    let data = [...fruitData];
    
    // Step 1: Filter if needed
    if (showTopFour) {
        // Get top 4 by votes (always sort by votes first to find top 4)
        data.sort((a, b) => b.votes - a.votes);
        data = data.slice(0, 4);
        console.log('    └─ Filtered to top 4 by votes:', data.map(d => d.fruit));
    }
    
    // Step 2: Apply sort preference
    if (currentSort === "name") {
        data.sort((a, b) => a.fruit.localeCompare(b.fruit));
    } else if (currentSort === "votes") {
        data.sort((a, b) => b.votes - a.votes);
    }
    
    return data;
}

// ===========================================
// MASTER UPDATE FUNCTION (SYNCHRONIZE ALL CHARTS)
// ===========================================

/**
 * Update all three visualizations at once with the same dataset
 * 
 * This function is called when the user:
 * - Clicks a sort button (Sort by Name / Sort by Votes)
 * - Clicks the Show Top 4 / Show All toggle
 * 
 * Process:
 * 1. Get current display data (applies sort + filter based on UI state)
 * 2. Call updateBarChart(data) → horizontal bar chart
 * 3. Call updateDonutChart(data) → donut/pie chart
 * 4. Call updateBubbleChart(data) → packed bubble chart
 * 
 * Key Principle: SINGLE SOURCE OF TRUTH
 * - All three charts receive the identical dataset
 * - All three charts render the same fruits in the same order
 * - User never sees inconsistent data across visualizations
 * 
 * Benefits:
 * - Charts stay synchronized automatically
 * - Easy to debug: check here if charts are out of sync
 * - Clear data flow: UI state → getDisplayedData() → updateAllCharts() → all charts
 * - Modular: each chart update function is independent
 */
function updateAllCharts() {
    console.log('\n╔════════════════════════════════════════╗');
    console.log('║ 🔄  SYNCHRONIZING ALL CHARTS          ║');
    console.log('╚════════════════════════════════════════╝');
    console.log('Current state:');
    console.log('  • Sort mode: ' + currentSort);
    console.log('  • Filter: ' + (showTopFour ? 'Top 4' : 'All'));
    
    // Get the dataset that all charts will render
    // This is the single source of truth for displayed data
    const displayedData = getDisplayedData();
    console.log('  • Displaying: [' + displayedData.map(d => d.fruit).join(', ') + ']');
    console.log('');
    
    // Update each visualization with the same data
    // Each function is independent but uses identical input
    updateBarChart(displayedData);
    updateDonutChart(displayedData);
    updateBubbleChart(displayedData);
    
    console.log('✓ All three charts synchronized and rendering\n');
}

// ===========================================
// SETUP CHART
// ==========================================="

function setupChart() {
    console.log('\n📊 Setting up chart structure...\n');
    
    const chartContainer = document.getElementById('chart');
    if (!chartContainer) {
        console.error('❌ Chart container (#chart) not found!');
        return;
    }
    
    const width = chartContainer.offsetWidth || 800;
    const height = 400;
    
    console.log('  Container size:', width, 'x', height);
    console.log('  offsetWidth:', chartContainer.offsetWidth, 'offsetHeight:', chartContainer.offsetHeight);
    
    if (width === 0 || height === 0) {
        console.error('❌ Invalid chart dimensions! width=' + width + ', height=' + height);
        return;
    }
    
    const margin = { top: 20, right: 20, bottom: 40, left: 50 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    
    console.log('  Inner dimensions:', innerWidth, 'x', innerHeight);
    
    // Remove any existing SVG
    d3.select(chartContainer).selectAll('svg').remove();
    
    const svg = d3.select(chartContainer)
        .append('svg')
        .attr('viewBox', `0 0 ${width} ${height}`)
        .attr('width', '100%')
        .attr('height', '100%')
        .attr('preserveAspectRatio', 'xMidYMid meet');
    
    console.log('  ✓ SVG created with viewBox: 0 0', width, height);
    
    const innerGroup = svg.append('g')
        .attr('transform', `translate(${margin.left},${margin.top})`);
    
    // Get initial data for domain setup
    const initialData = getDisplayedData();
    console.log('  ✓ Initial data:', initialData.length, 'fruits');
    
    const maxVotes = 50;
    
    // Create scales
    const xScale = d3.scaleBand()
        .domain(initialData.map(d => d.fruit))
        .range([0, innerWidth])
        .padding(0.2);
    
    const yScale = d3.scaleLinear()
        .domain([0, maxVotes])
        .range([innerHeight, 0]);
    
    console.log('✓ Scales created');
    
    // Create axes
    innerGroup.append('g')
        .attr('class', 'x-axis')
        .attr('transform', `translate(0,${innerHeight})`)
        .call(d3.axisBottom(xScale))
        .selectAll('text')
        .attr('fill', '#666')
        .attr('font-size', '12px');
    
    innerGroup.append('g')
        .attr('class', 'y-axis')
        .call(d3.axisLeft(yScale))
        .selectAll('text')
        .attr('fill', '#666')
        .attr('font-size', '12px');
    
    console.log('✓ Axes created');
    
    // Create gridlines
    innerGroup.append('g')
        .attr('class', 'gridlines')
        .call(d3.axisLeft(yScale)
            .tickSize(-innerWidth)
            .tickFormat('')
        );
    
    console.log('✓ Gridlines created');
    
    // ===== INITIAL BARS (ENTER PHASE) =====
    
    const bars = innerGroup.selectAll('.bar')
        .data(initialData, d => d.fruit)
        .enter()
        .append('rect')
        .attr('class', 'bar')
        .attr('x', d => xScale(d.fruit))
        .attr('y', innerHeight)
        .attr('width', xScale.bandwidth())
        .attr('height', 0)
        .attr('fill', d => d.color)
        .attr('rx', 4)
        .attr('ry', 4);
    
    bars.transition()
        .duration(800)
        .ease(d3.easeQuadOut)
        .attr('y', d => yScale(d.votes))
        .attr('height', d => innerHeight - yScale(d.votes));
    
    // Attach hover interactions
    attachHoverInteractions(bars);
    
    console.log('✓ Bars created with hover interactions');
    
    // ===== INITIAL LABELS =====
    
    const labels = innerGroup.selectAll('.bar-label')
        .data(initialData, d => d.fruit)
        .enter()
        .append('text')
        .attr('class', 'bar-label')
        .attr('x', d => xScale(d.fruit) + xScale.bandwidth() / 2)
        .attr('y', innerHeight - 10)
        .attr('text-anchor', 'middle')
        .text(d => d.votes)
        .attr('fill', '#333')
        .attr('font-size', '14px')
        .attr('font-weight', 'bold');
    
    labels.transition()
        .duration(800)
        .ease(d3.easeQuadOut)
        .attr('y', d => yScale(d.votes) - 10);
    
    console.log('✓ Labels created');
    
    // Save components for updates
    window.chartComponents = {
        svg, innerGroup, width, height, margin,
        innerWidth, innerHeight, xScale, yScale
    };
    
    console.log('✓ Chart setup complete!\n');
}

// ===========================================
// HOVER INTERACTION HELPER
// ===========================================

/**
 * Attaches hover event listeners to bars
 * Extracted into function so it can be reused for enter/update sets
 */
function attachHoverInteractions(barSelection) {
    barSelection
        .on('mouseover', function(event, d) {
            // Highlight this fruit in all three charts
            highlightFruit(d.fruit);
            
            // Keep this specific bar extra bright (on top of the highlight effect)
            d3.select(this)
                .attr('opacity', 0.7)
                .style('filter', 'brightness(0.85)');
            
            // Show tooltip with vote information
            const totalVotes = fruitData.reduce((sum, item) => sum + item.votes, 0);
            const percentage = ((d.votes / totalVotes) * 100).toFixed(1);
            
            tooltip.querySelector('.tooltip-fruit').textContent = d.fruit;
            tooltip.querySelector('.tooltip-votes').textContent = `${d.votes} votes (${percentage}%)`;
            
            moveTooltip(event);
            tooltip.classList.add('visible');
        })
        .on('mousemove', function(event, d) {
            moveTooltip(event);
        })
        .on('mouseout', function(event, d) {
            // Clear highlighting in all charts
            clearHighlight();
            
            // Reset this bar to normal
            d3.select(this)
                .attr('opacity', 1)
                .style('filter', 'brightness(1)');
            
            // Hide tooltip
            tooltip.classList.remove('visible');
        });
}

// ===========================================
// UPDATE CHART WITH ENTER/UPDATE/EXIT
// ===========================================

/**
 * Master update function: handles filtering, sorting, and D3 transitions
 * 
 * Demonstrates D3's fundamental pattern:
 * - ENTER: Creates new elements (bars entering when filtering changes)
 * - UPDATE: Transitions existing elements (bars moving when sort changes)
 * - EXIT: Removes old elements (bars leaving when filtering changes)
 * 
 * The key function (d => d.fruit) ensures each bar is matched by fruit name,
 * not DOM position, so identity is preserved through all transformations.
 */
function updateBarChart(displayData) {
    if (!window.chartComponents) {
        console.error('❌ Bar chart not initialized');
        return;
    }
    
    const { innerGroup, innerWidth, innerHeight, xScale, yScale } = window.chartComponents;
    const duration = 750;
    
    console.log('  📊 Updating bar chart (' + displayData.length + ' fruits)');
    
    // Update scale domain with new fruit order
    xScale.domain(displayData.map(d => d.fruit));
    
    // ===== BARS: ENTER / UPDATE / EXIT PATTERN =====
    
    const bars = innerGroup.selectAll('.bar')
        .data(displayData, d => d.fruit);  // KEY FUNCTION: match by fruit name
    
    // EXIT: Remove bars that are no longer in data
    bars.exit()
        .transition()
        .duration(duration)
        .attr('opacity', 0)
        .attr('height', 0)
        .attr('y', innerHeight)
        .remove();
    
    // ENTER: Create new bars (for filtering changes)
    const barsEnter = bars.enter()
        .append('rect')
        .attr('class', 'bar')
        .attr('x', d => xScale(d.fruit))
        .attr('y', innerHeight)
        .attr('width', xScale.bandwidth())
        .attr('height', 0)
        .attr('fill', d => d.color)
        .attr('rx', 4)
        .attr('ry', 4)
        .attr('opacity', 0);
    
    // ENTER + UPDATE: Transition all bars (newly created + existing) to final state
    barsEnter.merge(bars)
        .transition()
        .duration(duration)
        .ease(d3.easeQuadInOut)
        .attr('x', d => xScale(d.fruit))
        .attr('y', d => yScale(d.votes))
        .attr('height', d => innerHeight - yScale(d.votes))
        .attr('width', xScale.bandwidth())
        .attr('opacity', 1);
    
    // Reattach hover interactions to merged set (both enter and update)
    attachHoverInteractions(barsEnter.merge(bars));
    
    console.log('  Bars: ' + barsEnter.size() + ' entering, ' + 
                bars.size() + ' updating, ' + bars.exit().size() + ' exiting');
    
    // ===== LABELS: ENTER / UPDATE / EXIT PATTERN =====
    
    const labels = innerGroup.selectAll('.bar-label')
        .data(displayData, d => d.fruit);  // KEY FUNCTION: match by fruit name
    
    // EXIT: Remove labels
    labels.exit()
        .transition()
        .duration(duration)
        .attr('opacity', 0)
        .attr('y', innerHeight)
        .remove();
    
    // ENTER: Create new labels
    const labelsEnter = labels.enter()
        .append('text')
        .attr('class', 'bar-label')
        .attr('x', d => xScale(d.fruit) + xScale.bandwidth() / 2)
        .attr('y', innerHeight)
        .attr('text-anchor', 'middle')
        .text(d => d.votes)
        .attr('fill', '#333')
        .attr('font-size', '14px')
        .attr('font-weight', 'bold')
        .attr('opacity', 0);
    
    // ENTER + UPDATE: Transition all labels
    labelsEnter.merge(labels)
        .transition()
        .duration(duration)
        .ease(d3.easeQuadInOut)
        .attr('x', d => xScale(d.fruit) + xScale.bandwidth() / 2)
        .attr('y', d => yScale(d.votes) - 10)
        .attr('opacity', 1);
    
    console.log('  Labels updated');
    
    // ===== X-AXIS: UPDATE =====
    
    innerGroup.select('.x-axis')
        .transition()
        .duration(duration)
        .ease(d3.easeQuadInOut)
        .call(d3.axisBottom(xScale))
        .selectAll('text')
        .attr('fill', '#666')
        .attr('font-size', '12px');
    
    console.log('  ✓ Bar chart updated');
}

// ===========================================
// SORT BUTTONS
// ===========================================

function setupSortButtons() {
    console.log('Setting up sort buttons...\n');
    
    const sortByNameBtn = document.getElementById('sortByNameBtn');
    const sortByVotesBtn = document.getElementById('sortByVotesBtn');
    
    if (!sortByNameBtn || !sortByVotesBtn) {
        console.error('❌ Sort buttons not found!');
        return;
    }
    
    sortByNameBtn.addEventListener('click', function() {
        if (currentSort !== 'name') {
            currentSort = 'name';
            sortByNameBtn.classList.add('active');
            sortByVotesBtn.classList.remove('active');
            updateAllCharts();  // Synchronize all three charts
        }
    });
    
    sortByVotesBtn.addEventListener('click', function() {
        if (currentSort !== 'votes') {
            currentSort = 'votes';
            sortByVotesBtn.classList.add('active');
            sortByNameBtn.classList.remove('active');
            updateAllCharts();  // Synchronize all three charts
        }
    });
    
    console.log('✓ Sort buttons initialized\n');
}

// ===========================================
// TOGGLE BUTTON (Show Top 4)
// ===========================================

/**
 * Setup the "Show Top 4" toggle button
 * Demonstrates enter/exit when filtering changes
 */
function setupToggleButton() {
    console.log('Setting up toggle button...\n');
    
    const showTop4Btn = document.getElementById('showTop4Btn');
    
    if (!showTop4Btn) {
        console.error('❌ Toggle button not found!');
        return;
    }
    
    showTop4Btn.addEventListener('click', function() {
        showTopFour = !showTopFour;
        
        console.log('Show Top 4 clicked! New state:', showTopFour);
        
        // Update button visual state
        if (showTopFour) {
            showTop4Btn.classList.add('active');
            showTop4Btn.textContent = 'Show All';
        } else {
            showTop4Btn.classList.remove('active');
            showTop4Btn.textContent = 'Show Top 4';
        }
        
        // Synchronize all three charts with new filter state
        updateAllCharts();
    });
    
    console.log('✓ Toggle button initialized\n');
}

// ===========================================
// DONUT CHART (Vote Distribution)
// ===========================================

/**
 * Initialize the donut chart
 * Sets up the SVG structure, scales, and initial visualization
 */
function initDonutChart() {
    console.log('\n🍩 Initializing donut chart...\n');
    
    const chartContainer = document.getElementById('donutChart');
    if (!chartContainer) {
        console.error('❌ Donut chart container (#donutChart) not found!');
        return;
    }
    
    const width = chartContainer.offsetWidth || 400;
    const height = 380;  // Increased from 350 for better vertical spacing
    
    console.log('  Container size:', width, 'x', height);
    console.log('  offsetWidth:', chartContainer.offsetWidth);
    
    if (width === 0) {
        console.error('❌ Donut chart container has 0 width!');
        return;
    }
    
    // Remove any existing SVG
    d3.select(chartContainer).selectAll('svg').remove();
    
    // Create SVG with proper margins for labels
    const svg = d3.select(chartContainer)
        .append('svg')
        .attr('viewBox', `0 0 ${width} ${height}`)
        .attr('width', '100%')
        .attr('height', '100%')
        .attr('preserveAspectRatio', 'xMidYMid meet');
    
    console.log('  ✓ SVG created');
    
    // Create group for the donut (centered with margin for labels)
    // Reduced radius calculation: more padding around edges for labels
    const radius = Math.min(width, height) / 2 - 60;  // Increased margin from 40 to 60
    
    const donutGroup = svg.append('g')
        .attr('transform', `translate(${width / 2},${height / 2})`);  // Better centering
    
    // Store for later updates
    window.donutChartComponents = {
        svg,
        donutGroup,
        width,
        height,
        radius
    };
    
    console.log('✓ Donut chart structure created with radius:', radius.toFixed(1));
    
    // Initial render with display data
    const initialData = getDisplayedData();
    updateDonutChart(initialData);
}

/**
 * Update the donut chart visualization
 * 
 * Called by updateAllCharts() with synchronized data from getDisplayedData()
 * (or called directly during initialization)
 * 
 * Renders vote distribution as a donut chart with colored slices.
 * Each slice represents one fruit, sized by its vote count.
 * 
 * Parameters:
 * - displayData: Array of fruit objects (from getDisplayedData())
 * 
 * D3 Pie & Arc Explanation:
 * 
 * 1. d3.pie() - Converts raw values into angles:
 *    - Takes an array of numbers
 *    - Returns array of objects with:
 *      * data: the original value
 *      * startAngle: angle where slice begins (radians)
 *      * endAngle: angle where slice ends (radians)
 *      * padAngle: padding between slices
 *    - Example: [42, 35, 28] → [
 *        {startAngle: 0, endAngle: 2.11, data: 42},
 *        {startAngle: 2.11, endAngle: 3.93, data: 35},
 *        etc...
 *      ]
 *
 * 2. d3.arc() - Converts angles into SVG paths:
 *    - Takes innerRadius and outerRadius
 *    - Uses startAngle and endAngle from pie output
 *    - Generates SVG path commands (M, A, L, etc.)
 *    - Result: SVG path for one donut slice
 *    - innerRadius creates the hole in the middle
 *    - outerRadius defines the slice width
 * 
 * Example calculation:
 * Input: {startAngle: 0, endAngle: 2.11}
 * Output: "M10,0 A10,10 0 0 1 -9.9,1.4 L-4.95,0.7 A5,5 0 0 0 5,0 Z"
 *         (this is an SVG arc path for a slice)
 */
function updateDonutChart(displayData) {
    if (!window.donutChartComponents) {
        console.error('❌ Donut chart not initialized!');
        return;
    }
    
    const { donutGroup, radius, width, height } = window.donutChartComponents;
    
    // ===== RADIUS CALCULATIONS (optimized for label spacing) =====
    
    // Keep donut hole proportional but ensure labels fit
    const innerRadius = radius * 0.65;  // Slightly larger hole (65% instead of 60%)
    const outerRadius = radius * 0.95;  // Reduce outer radius to leave space for labels
    
    // Label positioning: much closer to donut to stay within bounds
    // Instead of outerRadius + 30, use smaller offset that fits within SVG
    const labelOffset = (radius - outerRadius) + 15;  // ~5-15px from the arc edge
    
    console.log('🔄 Updating donut chart with', displayData.length, 'fruits');
    console.log('  Radii: inner=' + innerRadius.toFixed(0) + ', outer=' + outerRadius.toFixed(0) + ', label offset=' + labelOffset.toFixed(0));
    
    // ===== STEP 1: PREPARE DATA =====
    
    // Calculate total votes
    const totalVotes = displayData.reduce((sum, d) => sum + d.votes, 0);
    
    // Add percentage to each fruit
    const dataWithPercentage = displayData.map(d => ({
        ...d,
        percentage: ((d.votes / totalVotes) * 100).toFixed(1)
    }));
    
    // ===== STEP 2: CREATE PIE GENERATOR =====
    
    // d3.pie() converts vote values into angles
    // .value() specifies which field to use (votes)
    // .padAngle() adds spacing between slices
    const pie = d3.pie()
        .value(d => d.votes)
        .padAngle(0.02);  // Small padding between slices
    
    // Generate pie data (with start/end angles)
    const pieData = pie(dataWithPercentage);
    
    console.log('Pie angles calculated for', pieData.length, 'slices');
    
    // ===== STEP 3: CREATE ARC GENERATOR =====
    
    // d3.arc() converts angles into SVG paths
    // innerRadius creates the hole
    // outerRadius defines the slice width
    const arc = d3.arc()
        .innerRadius(innerRadius)
        .outerRadius(outerRadius);
    
    // ===== STEP 4: DATA JOIN (ENTER/UPDATE/EXIT) =====
    
    const slices = donutGroup.selectAll('.donut-slice')
        .data(pieData, (d, i) => d.data.fruit);  // Key by fruit name
    
    // EXIT: Remove old slices
    slices.exit()
        .transition()
        .duration(500)
        .attr('opacity', 0)
        .remove();
    
    // ENTER: Create new slices
    const slicesEnter = slices.enter()
        .append('g')
        .attr('class', 'donut-slice')
        .attr('opacity', 0);
    
    // Add path for each slice
    slicesEnter.append('path')
        .attr('class', 'donut-path')
        .attr('fill', d => d.data.color)
        .attr('stroke', 'white')
        .attr('stroke-width', 2);
    
    // Add percentage label outside slice
    slicesEnter.append('text')
        .attr('class', 'donut-label')
        .attr('font-size', '12px')
        .attr('font-weight', 'bold')
        .attr('fill', '#333')
        .attr('text-anchor', 'middle')
        .attr('pointer-events', 'none');
    
    // ENTER + UPDATE: Transition all slices
    slicesEnter.merge(slices)
        .transition()
        .duration(700)
        .ease(d3.easeQuadInOut)
        .attr('opacity', 1);
    
    // Update slice paths with arc
    donutGroup.selectAll('.donut-path')
        .transition()
        .duration(700)
        .ease(d3.easeQuadInOut)
        .attr('d', arc);
    
    // Update slice labels (position just outside the donut, with bounds checking)
    donutGroup.selectAll('.donut-label')
        .text(d => d.data.percentage + '%')
        .transition()
        .duration(700)
        .ease(d3.easeQuadInOut)
        .attr('transform', d => {
            // Position label at midpoint of slice, just outside the donut arc
            const angle = (d.startAngle + d.endAngle) / 2;
            
            // Use labelOffset to position labels close to the arc
            // This puts them within the donut chart area, not beyond
            const labelRadius = outerRadius + labelOffset;
            
            let x = Math.cos(angle - Math.PI / 2) * labelRadius;
            let y = Math.sin(angle - Math.PI / 2) * labelRadius;
            
            // ===== BOUNDS CHECKING: Keep labels inside SVG =====
            // SVG canvas is width x height, centered at (0,0) due to transform
            // Safe boundaries: approximately ± (width/2 - 20) and ± (height/2 - 20)
            const maxX = width / 2 - 25;
            const maxY = height / 2 - 25;
            
            // Clamp x and y to stay within bounds
            x = Math.max(-maxX, Math.min(maxX, x));
            y = Math.max(-maxY, Math.min(maxY, y));
            
            return `translate(${x},${y})`;
        });
    
    // Add hover interactions to slices
    donutGroup.selectAll('.donut-slice')
        .on('mouseover', function(event, d) {
            // Highlight this fruit in all three charts
            highlightFruit(d.data.fruit);
            
            // Highlight the hovered slice extra
            d3.select(this).select('.donut-path')
                .transition().duration(200)
                .attr('opacity', 0.8)
                .style('filter', 'brightness(0.9)');
            
            // Show tooltip
            tooltip.querySelector('.tooltip-fruit').textContent = d.data.fruit;
            tooltip.querySelector('.tooltip-votes').textContent = 
                `${d.data.votes} votes (${d.data.percentage}%)`;
            
            moveTooltip(event);
            tooltip.classList.add('visible');
        })
        .on('mousemove', function(event, d) {
            moveTooltip(event);
        })
        .on('mouseout', function(event, d) {
            // Clear highlighting in all charts
            clearHighlight();
            
            // Remove highlight from this slice
            d3.select(this).select('.donut-path')
                .transition().duration(200)
                .attr('opacity', 1)
                .style('filter', 'brightness(1)');
            
            // Hide tooltip
            tooltip.classList.remove('visible');
        });
    
    // ===== CENTER LABEL: Total Votes =====
    
    // Remove old center label if it exists
    donutGroup.selectAll('.donut-center-label').remove();
    
    // Add new center labels
    donutGroup.append('text')
        .attr('class', 'donut-center-label')
        .attr('text-anchor', 'middle')
        .attr('y', -10)
        .attr('font-size', '12px')
        .attr('fill', '#999')
        .text('Total Votes');
    
    donutGroup.append('text')
        .attr('class', 'donut-center-label')
        .attr('text-anchor', 'middle')
        .attr('y', 12)
        .attr('font-size', '20px')
        .attr('font-weight', 'bold')
        .attr('fill', '#333')
        .text(totalVotes);
    
    console.log('✓ Donut chart updated: ' + displayData.length + ' slices, ' + totalVotes + ' total votes\n');
}

// ===========================================
// BUBBLE CHART (Using Pack Layout)
// ===========================================

/**
 * Initialize the packed bubble chart
 * Clean implementation with single coordinate system
 */
function initBubbleChart() {
    console.log('\n🫧 Initializing bubble chart...\n');
    
    const chartContainer = document.getElementById('bubbleChart');
    if (!chartContainer) {
        console.error('❌ Bubble chart container not found!');
        return;
    }
    
    // Get actual container dimensions
    const rect = chartContainer.getBoundingClientRect();
    const containerWidth = rect.width || 400;
    const containerHeight = rect.height || 380;
    
    console.log('  Container size:', containerWidth.toFixed(0), 'x', containerHeight.toFixed(0));
    
    if (containerWidth < 50 || containerHeight < 50) {
        console.error('❌ Container too small!');
        return;
    }
    
    // Remove any existing SVG
    d3.select(chartContainer).selectAll('svg').remove();
    
    // Create SVG with responsive viewBox
    const svg = d3.select(chartContainer)
        .append('svg')
        .attr('viewBox', `0 0 ${containerWidth} ${containerHeight}`)
        .attr('width', '100%')
        .attr('height', '100%')
        .attr('preserveAspectRatio', 'xMidYMid meet')
        .style('background', 'transparent');
    
    console.log('✓ SVG created');
    
    // Define dimensions with margins
    const margin = 24;
    const width = containerWidth;
    const height = containerHeight;
    const innerWidth = width - margin * 2;
    const innerHeight = height - margin * 2;
    
    // Create centered square plotting area
    const plotSize = Math.min(innerWidth, innerHeight) - 20;
    const plotX = margin + (innerWidth - plotSize) / 2;
    const plotY = margin + (innerHeight - plotSize) / 2;
    
    console.log('  Inner dimensions:', innerWidth.toFixed(0), 'x', innerHeight.toFixed(0));
    console.log('  Plot size:', plotSize.toFixed(0), 'positioned at:', plotX.toFixed(0), ',', plotY.toFixed(0));
    
    // Create single plotting group with consistent coordinates
    // All rendered elements will use this group's local coordinate system
    const plotGroup = svg.append('g')
        .attr('class', 'bubble-plot-group')
        .attr('transform', `translate(${plotX}, ${plotY})`);
    
    // Store for updates
    window.bubbleChartComponents = {
        svg,
        plotGroup,
        plotSize
    };
    
    console.log('✓ Bubble chart initialized\n');
    
    // Render initial data
    const initialData = getDisplayedData();
    updateBubbleChart(initialData);
}

/**
 * Update the packed bubble chart
 * 
 * Called by updateAllCharts() with synchronized data from getDisplayedData()
 * (or called directly during initialization)
 * 
 * Renders fruit votes as packed circles with fruit emojis inside.
 * Circle size encodes vote count with exaggerated scaling for visual clarity.
 * All circles stay contained within the bubble chart card boundary.
 * 
 * Parameters:
 * - displayData: Array of fruit objects (from getDisplayedData())
 * 
 * Uses clean local coordinates: all positions relative to plotGroup
 * Applies size exaggeration (votes^1.6) for better visual differentiation
 */
function updateBubbleChart(displayData) {
    if (!window.bubbleChartComponents) {
        console.error('❌ Bubble chart not initialized!');
        return;
    }
    
    const { plotGroup, plotSize } = window.bubbleChartComponents;
    
    console.log('🔄 Updating bubble chart with', displayData.length, 'fruits');
    
    // Prepare data with percentages
    const totalVotes = displayData.reduce((sum, d) => sum + d.votes, 0);
    const dataWithPercentage = displayData.map(d => ({
        ...d,
        percentage: ((d.votes / totalVotes) * 100).toFixed(1),
        // ===== SIZE EXAGGERATION FOR VISUAL CLARITY =====
        // Transform votes to exaggerate differences for better visibility
        // displaySize = votes^1.72 makes bubbles even more prominent while keeping differences obvious
        // Example: 22 vs 42 votes becomes 22^1.72=127 vs 42^1.72=382 (very clear difference)
        // Increased from 1.6 to 1.72 to make bubbles more visually prominent for presentation
        displaySize: Math.pow(d.votes, 1.72)
    }));
    
    console.log('  Size exaggeration applied (votes^1.72 for larger bubbles)');
    
    // Build hierarchy using displaySize for bubble sizing
    // This makes visual differences more noticeable while keeping labels accurate
    const root = d3.hierarchy({
        children: dataWithPercentage
    })
        .sum(d => d.displaySize)  // Use exaggerated size for packing
        .sort((a, b) => b.value - a.value);
    
    // Apply pack layout to the square plotting area
    // This calculates positions within [0, plotSize] x [0, plotSize]
    // Reduced padding to 6 (from 8) to allow bubbles more efficient packing
    // Smaller padding gives more space for bubble growth while staying within bounds
    const packedRoot = d3.pack()
        .size([plotSize, plotSize])
        .padding(6)(root);
    
    // Get leaf nodes (only the fruit circles, not the root)
    const leaves = packedRoot.leaves();
    
    console.log('  Packed leaves:', leaves.length, 'circles');
    
    // ===== DATA JOIN: ENTER / UPDATE / EXIT =====
    
    // Bind data to node groups
    const nodes = plotGroup.selectAll('.bubble-node')
        .data(leaves, d => d.data.fruit);
    
    // EXIT: Remove nodes that are no longer in data
    nodes.exit()
        .transition()
        .duration(400)
        .attr('opacity', 0)
        .remove();
    
    // ENTER: Create new nodes with circle and text
    const enter = nodes.enter()
        .append('g')
        .attr('class', 'bubble-node')
        .attr('opacity', 0);
    
    // Add circle to each node
    // At cx=0, cy=0 in the node's local coordinate system
    // Colored circle provides the visual data encoding (size and color)
    enter.append('circle')
        .attr('class', 'bubble-circle')
        .attr('cx', 0)
        .attr('cy', 0)
        .attr('r', d => d.r)
        .attr('fill', d => d.data.color)
        .attr('stroke', '#fff')
        .attr('stroke-width', 2);
    
    // Add emoji to each node for visual fruit recognition
    // Emoji is scaled based on bubble radius
    // Large bubbles can fit both emoji and text, small bubbles show emoji only
    enter.append('text')
        .attr('class', 'bubble-emoji')
        .attr('x', 0)
        .attr('y', d => d.r > 32 ? -8 : 0)  // Position higher if fruit name will follow
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('pointer-events', 'none')
        .attr('font-size', d => {
            // Scale emoji size with bubble radius (90% of radius as font size)
            return Math.max(16, d.r * 0.9) + 'px';
        })
        .text(d => fruitEmojiMap[d.data.fruit] || '🍎');
    
    // Add fruit name label below emoji for larger bubbles only
    // Small bubbles show only emoji for clarity
    enter.append('text')
        .attr('class', 'bubble-label')
        .attr('x', 0)
        .attr('y', d => d.r > 32 ? 14 : -999)  // Position below emoji or hide for small bubbles
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('font-weight', 'bold')
        .attr('fill', '#fff')
        .attr('pointer-events', 'none')
        .attr('font-size', d => {
            // Show label only if circle is large enough
            return d.r > 32 ? '11px' : '0px';
        })
        .text(d => d.data.fruit);
    
    // ENTER + UPDATE: Position nodes and transition to final state
    // Transform places each node at its (x, y) position
    // All content inside renders at 0,0 relative to the transform
    enter.merge(nodes)
        .transition()
        .duration(600)
        .ease(d3.easeQuadInOut)
        .attr('opacity', 1)
        .attr('transform', d => `translate(${d.x}, ${d.y})`);
    
    // ===== HOVER INTERACTIONS =====
    
    plotGroup.selectAll('.bubble-node')
        .on('mouseover', function(event, d) {
            // Highlight this fruit in all three charts
            highlightFruit(d.data.fruit);
            
            // Highlight circle extra
            d3.select(this).select('.bubble-circle')
                .transition()
                .duration(150)
                .attr('opacity', 0.85)
                .style('filter', 'brightness(0.9)');
            
            // Show tooltip with ORIGINAL vote values (not displaySize)
            tooltip.querySelector('.tooltip-fruit').textContent = d.data.fruit;
            tooltip.querySelector('.tooltip-votes').textContent = 
                `${d.data.votes} votes (${d.data.percentage}%)`;
            
            moveTooltip(event);
            tooltip.classList.add('visible');
        })
        .on('mousemove', event => moveTooltip(event))
        .on('mouseout', function() {
            // Clear highlighting in all charts
            clearHighlight();
            
            // Remove highlight from circle
            d3.select(this).select('.bubble-circle')
                .transition()
                .duration(150)
                .attr('opacity', 1)
                .style('filter', 'brightness(1)');
            
            // Hide tooltip
            tooltip.classList.remove('visible');
        });
    
    console.log('✓ Bubble chart updated\n');
}

/**
 * ===== WHY THE PREVIOUS IMPLEMENTATION BROKE =====
 * 
 * THE PROBLEM:
 * The previous approach mixed multiple coordinate systems:
 * 1. SVG coordinates: 0,0 at top-left
 * 2. ClipPath coordinates: defined at one location in SVG
 * 3. Plot group coordinates: translated to a different location
 * 4. Node group coordinates: each translated again
 * 5. Clamping logic: applied to positions without clear system reference
 * 
 * When position clamping was applied, it clamped coordinates thinking they
 * were in one system (plotGroup-local), but clipPath was checking against
 * a different system (SVG absolute). This mismatch collapsed the layout.
 * 
 * EXAMPLE OF THE CONFUSION:
 * - Pack places circle at x=100 (in plotGroup coordinates)
 * - Clamp sees x=100 and thinks "this is in plotSize-based coords"
 * - Clamps it to bizarre values that made no sense in any system
 * - Result: all circles squeezed into narrow strip
 * 
 * WHY THIS CLEAN APPROACH WORKS:
 * 1. Single coordinate system throughout
 * 2. Container size is measured correctly with getBoundingClientRect()
 * 3. All calculations and rendering happen in plotGroup-local coordinates
 * 4. No clipping, no clamping, no conflicting transforms
 * 5. Pack layout stays within [0, plotSize]² by design (not by post-hoc clamping)
 * 6. Node positioning uses exactly one transform: translate(d.x, d.y)
 * 7. Circle and text both render at 0,0 relative to their node group
 * 
 * This is more reliable because:
 * - No coordinate system confusion or mental model conflicts
 * - Pack algorithm naturally stays within size bounds
 * - No need for defensive clamping or clipping
 * - Cleaner code, easier to debug, easier to maintain

/**
 * ===== WHY THIS FIX WORKS =====
 * 
 * PROBLEM WITH PREVIOUS APPROACH:
 * - d3.pack() was given a rectangular area (e.g., 330 x 380)
 * - Pack algorithm arranges circles to fit the given bounds
 * - In a wide-but-not-tall rectangle, packing skews horizontally
 * - Circles clustered to one side (e.g., right edge)
 * - Appearance: "stuck on right side" when actually correctly packed for that rectangle
 * 
 * HOW CENTERED SQUARE FIXES THIS:
 * - plotSize = Math.min(svgWidth, svgHeight) * 0.8
 * - Creates EQUAL width and height (e.g., 304 x 304)
 * - Pack algorithm now receives square bounds
 * - Circles pack symmetrically from center outward
 * - Translation to SVG center: translate(svgWidth/2, svgHeight/2)
 * - Result: Perfectly centered cluster, no overflow
 * 
 * CLIPPING PATH SAFETY:
 * - Even if a circle extends slightly beyond math bounds (rare)
 * - SVG clip-path masks it: invisible beyond the plotting region
 * - Guarantees no visual overflow
 * 
 * SQUARE vs RECTANGLE ANALOGY:
 * Imagine packing apples in boxes:
 * - Tall narrow box (330x380): Apples stack at bottom, appear off-center
 * - Square box (304x304): Apples spread evenly in all directions, perfectly centered


/**
 * ===== DEBUG SUMMARY & FIX EXPLANATION =====
 * 
 * ROOT CAUSE OF BLANK CHARTS:
 * When the page loaded and JavaScript ran, the container elements
 * (#chart, #donutChart, #bubbleChart) might not have been fully laid out
 * by the browser's CSS engine. This caused offsetWidth to be 0, resulting
 * in SVGs being created with viewBox="0 0 0 380" (zero width), rendering nothing.
 * 
 * THE FIX (5 parts):
 * 
 * 1. waitForContainersAndInit() function:
 *    - Polls containers every 50ms up to 10 times
 *    - Waits for all containers to have offsetWidth > 0
 *    - Only then calls initializeAllCharts()
 *    - Ensures proper browser layout before SVG creation
 * 
 * 2. Improved error handling in initialization:
 *    - Each init function now checks if its container exists
 *    - Returns early if offsetWidth is 0 with error message
 *    - Prevents creation of invalid SVGs
 * 
 * 3. Enhanced debug logging:
 *    - setupChart(), initDonutChart(), initBubbleChart()
 *    - All now log their container dimensions
 *    - Makes it easy to diagnose sizing issues
 * 
 * 4. Try/catch wrapper in initializeAllCharts():
 *    - Catches and logs any JavaScript errors during init
 *    - Helps identify which specific chart fails
 * 
 * 5. INITIALIZATION ORDER (now guaranteed):
 *    a) DOM loads → DOMContentLoaded fires
 *    b) waitForContainersAndInit() polls for valid container sizes
 *    c) Once all containers have width, initializeAllCharts() runs:
 *       - setupChart() → creates bar chart SVG + initial bars
 *       - initDonutChart() → creates donut SVG + calls updateDonutChart()
 *       - initBubbleChart() → creates bubble SVG + calls updateBubbleChart()
 *       - setupSortButtons() → attaches click handlers
 *       - setupToggleButton() → attaches toggle handlers
 *    d) All three charts now visible with data rendered
 * 
 * WHAT WAS WORKING BEFORE:
 * - HTML structure was correct
 * - CSS layout was correct
 * - D3 code was correct
 * 
 * WHAT CHANGED:
 * - Added timing control to wait for CSS layout
 * - Added defensive null/zero-width checks
 * - Added better error reporting
 */

console.log('🍎 Fruits Survey D3 Project');
console.log('='.repeat(50));
console.log('✓ D3 v7 loaded from CDN');
console.log('✓ Enter/Update/Exit pattern ready');
console.log('✓ Open console (F12) for debug messages');
console.log('='.repeat(50) + '\n');
