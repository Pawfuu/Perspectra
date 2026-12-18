# Perspectra change history

Dates and identifiers refer to the local Git history. The freeze review follows the latest listed commit.

## 18 December 2026 · Code freeze review

- Repaired failed-upload recovery during pending correction, sparse corner validation and retained image references after removal.
- Shared the working coordinate conversion and Jacobian data. Removed unused styles and documented the numerical and asynchronous code.
- Expanded invalid-file, keyboard, worker deadline, pixel integrity and state recovery checks. Recorded [verification results](TESTING.md) and [exam evidence guidance](PROJECT_REPORT_GUIDE.md).
- Kept the existing routes, solver approach, score policy, OCR packages and export formats.

## 18 December 2026 · Math Explorer and OCR stabilization

- `e444b2e` recorded intermediate matrices and substitutions, added current-document reports, verified corner residuals and presented local Jacobian directions. Separated PNG download from text progress and exposed the native worker for cleanup during startup.
- `9da1111` updated the OCR workflow and shared views. See [OCR measurements](OCR.md) for the recognition pipeline and review limitations.

## 16 December 2026 · Studio and analysis

- `484857d` refined OCR, quality measurements and calibration. The six-indicator estimate takes crop geometry and available source samples into account.
- `4903272` introduced the responsive Studio, keyboard coordinates, comparison, local OCR and editable text workflow.

## 15 December 2026 · Geometry and baseline

- `7507e86` separated math, image processing and state. Corrected normalization, singularity checks, pin validation and inclusive sampling.
- `7425744` preserved the starting project. [Audit](AUDIT.md) retains the original failure evidence and later resolutions.
