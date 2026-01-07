# StandardBuilder

A Claris AI time study tool for capturing engineered labor standards.

## Features

- **Continuous timing** - Timer runs constantly, tap determinants to switch which bucket captures time
- **Default determinants** - PF&D and Indirect always included
- **Custom determinants** - Add task-specific time elements
- **Performance rating** - Normalize observed times to 100% pace
- **Study history** - View and export past studies
- **CSV export** - Download lap-level data for analysis

## Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The app will open at http://localhost:3000

### Build for Production

```bash
npm run build
```

Output will be in the `dist` folder.

## Usage

1. Click **+ New Time Study**
2. Enter study name (e.g., "Pick to Cart - Zone A")
3. Enter worker name
4. Set performance rating (100% = normal pace)
5. Add any custom determinants for this task
6. Click **Start Study**
7. Tap determinant buttons to switch which element is capturing time
8. Click **End Study** when complete
9. Review normalized times and export CSV

## Project Structure

```
standard-builder-app/
├── src/
│   ├── assets/
│   │   └── claris-logo.png    # Claris logo
│   ├── StandardBuilder.jsx     # Main app component
│   └── main.jsx               # Entry point
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

## Future Enhancements

- [ ] Undo last lap switch
- [ ] Pause/resume capability  
- [ ] Notes per study
- [ ] Multiple workers in same study
- [ ] Regression analysis built-in
- [ ] PWA offline support
