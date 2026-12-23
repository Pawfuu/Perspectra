# How Perspectra rectifies a photographed page

The [curriculum alignment](CURRICULUM_ALIGNMENT.md) gives the PDF pages, formulas and source functions for each step. The examples in the first section can be checked on paper. The Explorer uses the current rectification for its document calculations and identifies the separate classroom operator example.

## Concepts learned in MATH 018

### Vectors and coordinates · Lessons 1.1 and 1.2

**Practice example.** Let A = (1, 1), B = (4, 1), C = (4, 5) and D = (1, 5). Treat each pair as a position vector in ℝ².

1. Subtract the starting point to form a = B − A = (3, 0) and b = D − A = (0, 4).
2. Compute ‖a‖ = √(3² + 0²) = 3 and ‖b‖ = √(0² + 4²) = 4.
3. The dot product a·b = 3(0) + 0(4) = 0. Thus cos θ = 0/(3 × 4) = 0. The two edges are orthogonal and the angle is 90°.
4. Add the vectors and multiply by a scalar to get the mean ¼(A + B + C + D) = ¼(10, 12) = (2.5, 3).

### Matrices and Gaussian elimination · Lessons 1.3 and 2.1–2.4

**Practice example.** Solve x + 2y = 5 and 2x + 2y = 6. The 2 × 2 coefficient matrix multiplies a 2 × 1 column. Appending the right side makes a 2 × 3 augmented matrix.

```text
Original        R₂ ← ½R₂       R₁ ↔ R₂       R₂ ← R₂ − R₁
[1 2 | 5]       [1 2 | 5]      [1 1 | 3]     [1 1 | 3]
[2 2 | 6]       [1 1 | 3]      [1 2 | 5]     [0 1 | 2]
```

The Type II scaling, Type I swap and Type III replacement preserve the solution set. Back-substitution gives y = 2 and x = 3 − 2 = 1. Check the first equation with 1 + 2(2) = 5 and the second with 2(1) + 2(2) = 6. These hand-chosen operations illustrate the rules. The document stepper records its own pivot choices.

Lesson 2.1, PDF p. 37 requires a leading 1 in each nonzero row for **row echelon form (REF)**, with successive pivots farther right and zero rows last. This example meets those conditions. The 1 above the second pivot prevents **reduced row echelon form (RREF)**. The document solver stops with an upper triangular coefficient matrix whose pivots can differ from 1. The Explorer computes a separate REF for comparison by dividing each augmented row by its diagonal entry. Back-substitution uses the original triangular system.

### Determinants and inverses · Lessons 2.2–2.4 and Unit 2 LASS

**Classroom example from Unit 2 LASS, PDF pp. 6–8.** The cofactor Cᵢⱼ is (−1)ⁱ⁺ʲ times the determinant of the minor matrix obtained by deleting row i and column j.

```text
    [2  0 −1]        [3 −3 −2]                 [ 3 2  1]
M = [1  1  0]    C = [2  6  4]    adj(M) = Cᵀ = [−3 6 −1]
    [0 −2  3]        [1 −1  2]                 [−2 4  2]
```

The first row gives C₁₁ = 1(3) − 0(−2) = 3, C₁₂ = −[1(3) − 0(0)] = −3 and C₁₃ = 1(−2) − 1(0) = −2. Thus det M = 2(3) + 0(−3) + (−1)(−2) = 8. The matrix is nonsingular, so M⁻¹ = adj(M)/8. Check the first entry of MM⁻¹ by taking row one times column one, [2(3) + 0(−3) + (−1)(−2)]/8 = 1. The complete verification requires both products to equal I₃. A square matrix with determinant zero is singular and has no inverse.

### Linear transformations · Unit 2 LASS, PDF pp. 22–24

Open **Try a Basic Matrix Transformation** in Math Explorer. This optional 2 × 2 example works even without a document. Its controls affect only the example, leaving the selected corners, 3 × 3 homography, image and report unchanged.

Drag the open circle, tap inside the shaded square or use the x and y sliders. Each coordinate moves in half-unit steps from −3 to 3. The purple dot shows the result. Adjust the rotation angle, choose a scale factor or switch the reflection axis. **Reset** restores (2, 1) and a counterclockwise 90° turn. The y-axis reflection extends the x-axis example by reversing x and keeping y.

A linear transformation satisfies T(u + v) = T(u) + T(v) and T(αu) = αT(u). For the column x = (2, 1)ᵀ, compute T(x) = Mx using Cartesian axes with y upward. Each pair of brackets below lists the two rows of M.

| Classroom operator | Matrix | Image of x |
| --- | --- | --- |
| Identity | [[1, 0], [0, 1]] | (2, 1)ᵀ |
| Dilation by 2 | [[2, 0], [0, 2]] | (4, 2)ᵀ |
| Counterclockwise rotation by 90° | [[0, −1], [1, 0]] | (−1, 2)ᵀ |
| Reflection across the x-axis | [[1, 0], [0, −1]] | (2, −1)ᵀ |

For example, the rotation gives 0(2) − 1(1) = −1 in the first row and 1(2) + 0(1) = 2 in the second. These operators fix the origin. A page corner away from the origin can need to move to (0, 0) while other corners spread apart. The four invertible operators above cannot do this.

## Applying the concepts to a document

1. Subtract adjacent source pins to describe the photographed edges. The live angles explain the geometry. The working-image norms estimate the output dimensions.
2. Use the projective model below to produce an ordinary linear system in eight unknown coefficients. Solve it with the recorded row operations and back-substitution. Multiplying A by h should reproduce b to within roundoff.
3. Arrange the solution into Hₙ and restore pixel units. A cofactor expansion of the resulting H explains its determinant. The displayed inverse comes from the engine's normalized calculation. The Explorer also computes Cᵀ/det(H) for an illustrative entry and verifies both full products using the actual inverse.
4. Choose a document pin to see how H maps it to the rectangle. The report keeps the bottom-right example, whose output should agree with the last column and row. For the image itself, go backward with H⁻¹ to locate a color for every output pixel.

The model assumes one flat page and a pinhole-like perspective view. It cannot infer a sheet’s physical dimensions or undo curved paper and lens distortion from four points alone. All coordinates below refer to **pixel centers**, with x increasing rightward and y downward.

### Reading Math Explorer

Open **Math Explorer** after correcting a page in Document Studio. All four steps use the same selected corners and corrected image. The overview rounds numbers for readability.

| Step | Visible by default | Expand for details |
| --- | --- | --- |
| 1. Four Document Corners | Four source and destination pairs, edge vectors explained, output size | Working dimensions, edge lengths, dot products, angles, size calculation and center |
| 2. Equations and Gaussian Elimination | How the eight equations form an 8 × 8 system, the first recorded row replacement and how back-substitution works | Normalization, equations, the 8 × 9 augmented matrix, scaling, pivot choices, all elimination frames, triangular system, separate REF comparison, substitutions and residual |
| 3. Transformation Matrix and Inverse | H, its determinant, invertibility and H⁻¹ | Cofactors, adjugate, both identity products and corner errors. **Map a document corner** also offers a pin selector and a nested Jacobian diagram. |
| 4. Corrected Result | Original and corrected previews, output dimensions and inverse pixel sampling | Full-precision computation report |

In step 2, expand **All row operations and back-substitution**. Use the selector or **Previous** and **Next**. The starting frame contains all scaled rows. Each subsequent frame shows the matrix immediately after a pivot selection or elimination. The highlight follows the pivot or updated row. The last frame agrees with the upper triangular system shown below it.

**Save report** downloads the same UTF-8 text shown under **Full-precision computation report** and sent by **Copy all steps**. Each calculation is tied to the committed crop. It includes the filename, source and working sizes, destination raster, pixel and normalized corner pairs, equations, matrix snapshots, substitutions, pixel maps, local derivatives and numerical checks. The report describes the corrected image used for PNG. OCR can privately re-sample a more detailed region without replacing this calculation. A new selection clears the old walkthrough and disables its export while correction is pending or invalid.

To reproduce the calculation, use the original normalized 8×9 system in the report. Apply the row divisors, swaps and elimination factors in order, setting each eliminated entry to zero. Back-substitute from h8 to h1. The report serializes JavaScript numbers directly using round-trip decimal strings. UI rounding never feeds back into the solve. Different operation orders or numerical libraries can produce small differences in the last digits.

## Additional techniques required by the implementation

The following sections document the practical model, numerical choices and image processing. The lesson references cover their underlying algebra. Homographies, coordinate normalization, scaled partial pivoting, inverse sampling, bilinear interpolation and Jacobians are project extensions.

### 1. Validate the page before solving

[Geometry](../js/geometry.js) accepts four finite points inside the decoded image. For an unordered initial set, sort by angle around the centroid and start near the top left using minimum x + y. This starting-corner heuristic cannot infer reading orientation. During editing the pin labels stay fixed. Reordering a crossed drag would silently change which edges correspond.

For each consecutive pair of edge vectors a and b, calculate the signed cross product aₓbᵧ − aᵧbₓ. Four positive turns in the screen coordinate system indicate a strictly convex clockwise boundary. Mixed signs indicate a fold or crossing. A small absolute cross product relative to ‖a‖‖b‖ indicates nearly collinear edges.

Check all six pairwise distances, including the two diagonals. The engine rejects a distance at most 10⁻⁶ of the longest edge, a turn with |sin θ| ≤ 10⁻⁶ or area below 10⁻⁵ times the squared longest edge. The area is the sum of the two triangle areas across the first-to-third diagonal.

For a photographed document, additionally require one pixel of separation between every pair in both source and working coordinates. The following usability limits apply in the working buffer, where actual image detail is available.

| Check | Minimum | Reason |
| --- | ---: | --- |
| Perpendicular thickness | 4 px | For each edge, project the other vertices onto its unit normal. Take the largest distance from the edge, then the minimum across all edges. This catches narrow strips at any rotation. |
| Corner height | 1 px | Each pin must stand clear of the line between its two neighbors. A nearly triangular page can have ample total area. |
| Area | 64 px² | Avoid generating a document from too few samples. |
| Area divided by the product of the two longer opposing edge spans | 1/32 | Bound excessive expansion of a very oblique region into the estimated rectangle. |

These are application thresholds. The pure solver can still demonstrate smaller mathematical examples. For instance, the selection (0,0), (239,0), (478,0.1), (239,0.1) has a nonzero area of 23.9 px², but its second and fourth pins are only 0.1 px apart. The application rejects it before sampling or scoring.

### 2. Use a consistent pixel convention

For width W the valid horizontal centers are 0 through W − 1. The distance between the first and last centers is W − 1. Accordingly, estimate output width as one plus the rounded longer horizontal edge length in working pixels. Apply the same rule to height with the two vertical edges. Enforce the documented size limits, then construct destination corners (0,0), (W−1,0), (W−1,H−1), (0,H−1). Here H denotes height only in the rectangle notation. Solve using the original source pins and these destination centers. This preserves the meaning of the displayed source coordinates after downsampling.

Canvas display coordinates measure from the outside edge. To show source center x in a preview of width P from a source of width S, use (x + ½)P/S. Convert a pointer coordinate q relative to the displayed left edge back with qS/P − ½, using the **CSS** width for P. Clamp to the valid centers. For a resized working pixel buffer of width B the sample index is (x + ½)B/S − ½. Use separate height ratios for y. This handles integer rounding of each resize and keeps CSS scaling out of the solve.

**Identity control.** A 100×80 image has corners (0,0), (99,0), (99,79), (0,79). The estimated dimensions remain 100×80 and the mapping is identity. All 8,000 opaque pixels, including the last row and column, match exactly in the regression fixture. The old exclusive check lost 179 border pixels on its full-frame fixture.

### 3. Center and scale each point set

[The engine](../js/math.js) normalizes source and destination separately. Compute centroid (cₓ,cᵧ), mean Euclidean distance d to that centroid and s = √2/d. Apply this matrix to each homogeneous point.

```text
T = [ s  0  −s cₓ ]
    [ 0  s  −s cᵧ ]
    [ 0  0     1   ]
```

Raw equations contain products such as xu alongside 1. Centering and scaling bring typical coefficients closer in magnitude, reducing loss of precision during elimination. The normalized source origin is inside the convex page. For a finite map on that page, its homogeneous denominator at this origin is nonzero. Thus we can choose h₉ = 1 in the normalized frame, even if the last coefficient of the final pixel-space matrix is zero.

### 4. Solve eight equations and keep the operations

Use normalized points (x,y) and (u,v) in this section. If Hₙ has row-major entries h₁ through h₉, homogeneous division gives

```text
w = h₇x + h₈y + 1
u = (h₁x + h₂y + h₃) / w
v = (h₄x + h₅y + h₆) / w
```

Multiply by w and collect unknowns. Each pair contributes two rows of the augmented system.

```text
[ x  y  1   0  0  0   −xu  −yu | u ]
[ 0  0  0   x  y  1   −xv  −yv | v ]
```

Four pairs produce an 8×8 coefficient matrix and one right-hand side. The solver preserves the original system. For row i, let sᵢ be the largest absolute coefficient, excluding the right-hand side. Reject zero rows. Divide the entire augmented row, including bᵢ, by sᵢ. Select the largest remaining absolute pivot in each column of the scaled matrix. A scaled pivot at or below 10⁻¹² is rejected.

Scaling the arithmetic prevents a multiplier such as 10⁻²⁰⁰ / 10²⁰⁰ from rounding to zero. In the former overflow fixture, the two augmented rows [10³⁰⁸, 10³⁰⁸ | 10³⁰⁸] and [10³⁰⁸, −10³⁰⁸ | 0] become [1, 1 | 1] and [1, −1 | 0]. Elimination now yields [0, −2 | −1] and the solution (0.5, 0.5).

For row i below pivot k, subtract (aᵢₖ/aₖₖ) times row k. Back-substitute from the final row upward, subtracting known terms before dividing by the diagonal. The log records row divisors, pivot selections, swaps, nonzero elimination factors, triangular matrix and back-substitution values. Replaying the logged operations is part of the tests. The inspector rounds for display. The copy action serializes JavaScript numbers directly from the result so small perspective coefficients survive.

#### Supported numerical limits

The matrix utilities accept dense, nonempty rectangular arrays with finite numeric entries. Inner dimensions must match for multiplication. Elimination requires a square matrix and a matching vector. Determinants, inversion and point projection require exactly 3×3 matrices.

Arithmetic uses JavaScript binary64. Matrix entries and the checked arithmetic of elimination, cofactor expansion and inversion support zero or normal magnitudes from 2⁻¹⁰²² (about 2.225 × 10⁻³⁰⁸) through Number.MAX_VALUE (about 1.798 × 10³⁰⁸). Nonfinite or subnormal intermediates and nonzero products or quotients that underflow to zero are rejected. Even representable inputs may exceed these limits during processing. In particular, the standalone determinant uses direct cofactor expansion. Rescale inputs when a required intermediate exceeds this range.

Before accepting a solution, check every scaled equation against |aᵢ·x − bᵢ| ≤ 10⁻¹⁰ (‖aᵢ‖₁ ‖x‖∞ + |bᵢ|). The calculation divides both sides by a common magnitude to keep the residual finite. This tests whether the result satisfies the equations. Sensitivity to small input changes can still be high.

### 5. Recover the pixel-space map and verify both directions

Let Tₛ and T𝒹 be the two normalizations. Composition acts right to left.

```text
H    = T𝒹⁻¹ Hₙ Tₛ
H⁻¹  = Tₛ⁻¹ Hₙ⁻¹ T𝒹
```

Invert Hₙ in the better-scaled frame. For a general 3×3 matrix M, let D be diagonal with the three row maxima in absolute value. Form N = D⁻¹M. Reject |det(N)| at or below 10⁻¹² times the sum of the magnitudes of the six expansion terms. Compute N⁻¹ from the adjugate and recover M⁻¹ = N⁻¹D⁻¹ by dividing **columns** by the corresponding row scales. This handles diag(10²⁰⁰, 1, 10⁻²⁰⁰) without losing the smallest diagonal entry. Both MM⁻¹ and M⁻¹M must agree with the identity within 10⁻⁸ in every entry. This conservative check can reject a mathematically invertible matrix whose numerical inverse is unreliable.

The inspector reports det(H) for the particular pixel-space representative above. H and kH project to the same pixels for nonzero k, while det(kH) = k³ det(H). The built-in sample now uses a denominator of 1 at the source centroid. Its determinant is approximately 1.219209. The earlier 3.739445 used a different scale convention. Determinant magnitude is unsuitable as a quality score.

For each direction, w is affine in position. On a convex polygon its extrema occur at vertices. Require a common sign and minimum absolute w greater than 10⁻⁹ of the largest corner magnitude. This excludes a pole through the page even if the matrix is invertible. Check every correspondence after division in both directions, rejecting maximum errors above 10⁻⁷ times the larger of one pixel and the destination span from the first vertex. Individual projections also guard against nonfinite values and cancellation in w.

**Built-in sample.** The four corners (95,55), (375,35), (425,315), (50,295) map to a 377×285 raster with corner spans 376 and 284. In the Phase 1.1 Node verification run the largest forward and inverse corner errors were about 5.89 × 10⁻¹⁴ and 1.14 × 10⁻¹³ px. These are numerical residuals for the specified pins. They do not measure how closely a person placed the pins to a real page edge.

### 6. Inverse-map every output pixel

[Image processing](../js/image-processing.js) starts at each integer output center (u,v), evaluates H⁻¹[u,v,1]ᵀ and divides by its third component. Visiting all destinations prevents holes that forward scattering can leave. Tiny roundoff at a border is clamped. A genuinely out-of-bounds mapping aborts the correction. Only the synthetic photo generator deliberately fills areas outside the paper with background color.

For fractional working coordinates (x,y), set i = floor(x), j = floor(y), α = x − i and β = y − j. For each RGB channel interpolate the top and bottom pairs and then interpolate between them.

```text
top    = (1 − α) C(i,j)   + α C(i+1,j)
bottom = (1 − α) C(i,j+1) + α C(i+1,j+1)
output = (1 − β) top      + β bottom
```

At the last row or column, reuse the last available neighbor. Transparent inputs are composited on white before sampling. Input guides are drawn on a separate preview. The sample now projects its border and text together from one flat page. Two interpolations can soften edges, so an independent interior landmark also checks the algorithm.

**Worked perspective example.** Use (10,10), (20,10), (20,30), (10,20). The longer horizontal edge is √200 and the longer vertical edge is 20, giving a 15×21 output. A valid representative is

```text
[ 28   0  −280 ]
[  0  20  −200 ]
[  1   0     0 ]
```

Here u = 28 − 280/x and v = 20(y−10)/x. The last coefficient is zero, yet w = x stays between 10 and 20 over the page. Substitution maps the pins to (0,0), (14,0), (14,20), (0,20). Solving for the source of output (7,6) gives x = 40/3 and y = 14. For a fixture with RGB = (3x,3y,100) at integer centers, the red neighbors are 39 and 42. Weighting them by ⅔ and ⅓ gives 40. The verified output is (40,42,100).

### 7. Interpret the local basis

The input grid maps output lines back through H⁻¹. Its u and v arrows show quarter-page segments. The separate basis diagram describes **forward** changes at the arithmetic mean of the four source pins. Multiplication by H is linear in homogeneous coordinates. Division by the position-dependent third component generally makes the Cartesian map nonlinear. The first two columns of H alone therefore cannot describe global changes in Cartesian directions.

At the anchor, let (u,v) be the projected point and w its denominator. Differentiating each quotient gives the Jacobian

```text
J = (1/w) [ h₁₁ − u h₃₁   h₁₂ − u h₃₂ ]
          [ h₂₁ − v h₃₁   h₂₂ − v h₃₂ ]
```

Its columns are the local images of the source x and y basis directions. Both arrows share one drawing scale, preserving their relative lengths and angle. This derivative stays local even when a one-pixel step would land outside a narrow page or on a pole. For affine maps with w = 1 and h₃₁ = h₃₂ = 0 it reduces to the familiar top-left 2×2 block.
