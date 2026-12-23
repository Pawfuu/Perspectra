# Perspectra and MATH 018

**Defense overview.** I mark four points in a photo and pair them with the corners of a rectangle. A perspective model turns those pairs into eight linear equations. I solve for the coefficients by Gaussian elimination, check the inverse, and use it to find the source of each output pixel.

## Reading the references

Page numbers count **PDF pages starting at 1**, including repeated slides, annotations and title pages. The Unit 2 handout sometimes places two slides on one page. The source files are local course materials.

| Reference | Supplied PDF |
| --- | --- |
| 1.1 | MATH 018 Lesson 1.1 annotated.pdf |
| 1.2 | MATH 018 Lesson 1.2 annotated.pdf |
| 1.3 | MATH 018 Lesson 1.3.pdf |
| 2.1 | MATH 018 Lesson 2.1 recording.pdf |
| 2.2 | MATH 018 L2.2.pdf |
| 2.3–2.4 | MATH 018 L2.3 to L2.4.pdf |
| Unit 2 | UNIT 2 LASS.pdf |

**Direct** means directly taught and applied, including labeled classroom comparisons. **Application** means a taught concept extended to a practical use. **Advanced** marks implementation details for which the supplied lessons do not establish coverage. **Unnecessary** means outside this rectifier's purpose, even when taught.

## From lesson to computation

Function paths are relative to [js](../js/). The live walkthrough uses [computation.js](../js/computation.js) and [math-view.js](../js/math-view.js). The solving and sampling functions live in [math.js](../js/math.js), [geometry.js](../js/geometry.js) and [image-processing.js](../js/image-processing.js).

| Lesson | Topic | PDF pages | Formula or test | Perspectra implementation | Source function | Defense explanation |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Plane vectors, negative and difference | 5–7, 13 | a = B − A, b = D − A | Direct · Source edges | computation.js → cornerVectors | Subtract the common starting point so both arrows point away from the same corner. |
| 1.1 | Vector addition and scalar multiplication | 11, 18–25 | c = ¼(A + B + C + D) | Application · Mean of the pins | math.js → normalize, math-view.js → renderVectors | I add corresponding coordinates and divide by four. This center belongs to the four pins, and can differ from the area centroid of the page. |
| 1.2 | Dot product and norm | 10 | ‖a‖ = √(a·a) | Direct · Lengths and distances | geometry.js → distance, computation.js → cornerVectors | The difference of two pin positions gives an edge. Its length is measured in pixels. |
| 1.2 | Angle between vectors and orthogonality | 40, 52 | cos θ = (a·b)/(‖a‖ ‖b‖) | Direct · Interior angles, for explanation only | computation.js → cornerVectors | Nonzero vectors with zero dot product are perpendicular. A photographed right angle may look different. Angles do not decide whether a scan passes. |
| 1.2 | Use of norms | 10 | W = 1 + round(max(top, bottom)) before limits | Application · Raster dimensions | geometry.js → workingCorners, spans, destination, documentDestination | I compare opposing lengths in the working image and count both end pixels. The same rule gives height. |
| 1.3 | Matrix size and multiplication | 27, 59, 83–87 | (AB)ᵢⱼ = Σₖ aᵢₖ bₖⱼ | Direct · Matrix products | math.js → multiply, computation.js → computation | Inner dimensions match. Each answer is one row dotted with one column. A 3 × 3 times a 3 × 1 gives a 3 × 1. |
| 2.1, 2.2 | Linear system, augmented matrix and column combination | 2.1 pp. 8, 26 and 2.2 pp. 5–6 | Ah = b, b = Σⱼ hⱼ A[:,j] | Application · Eight equations for four pairs | math.js → getHomography, computation.js → computation | Each pair supplies a horizontal and a vertical equation. Eight coefficient columns plus one constants column make eight rows of nine entries. The model that supplies them is an extension. |
| 2.1, 2.3 | Elementary row operations and elementary matrices | 2.1 pp. 24, 48 and 2.3–2.4 pp. 3–7 | Rᵢ ↔ Rⱼ, Rᵢ ← αRᵢ (α ≠ 0), Rᵢ ← Rᵢ + αRⱼ | Direct · Types I, II and III | math.js → solveGauss, computation.js → operation, math-view.js → showFrame | Each operation preserves the solution set. Applying it directly has the effect of left multiplication by an elementary matrix E. The solver does not build E. |
| 2.1, 2.4 | Gaussian elimination and upper triangular matrices | 2.1 p. 24 and 2.3–2.4 pp. 24–27 | Rᵢ ← Rᵢ − (aᵢₖ/aₖₖ)Rₖ | Application · Forward elimination and back-substitution | math.js → solveGauss, computation.js → substitution | I eliminate below the diagonal. The last equation has only one unknown. I work upward, subtracting known terms and dividing by each diagonal coefficient. |
| 2.1 | REF and RREF | 37–43, 54 | Rᵢ ← Rᵢ/uᵢᵢ for this full-rank triangular system | Direct · Classroom comparison only | computation.js → computation (ref) | The course requires a leading 1 in each nonzero row. I divide a separate copy by its pivots. RREF would also require all other entries in each pivot column to be zero. |
| 2.2, 2.4 | Nonsingular matrices and determinant test | 2.2 p. 15 and 2.3–2.4 p. 67 | det H ≠ 0 ⇔ H⁻¹ exists | Direct · Test and verify both products | math.js → det3x3, invert3x3, computation.js → computation | I check HH⁻¹ and H⁻¹H against I₃. The size of det H depends on the chosen scale of H. |
| Unit 2 | Minor, cofactor and cofactor expansion | 1–3 | Cᵢⱼ = (−1)ⁱ⁺ʲ det(Mᵢⱼ), det H = Σⱼ H₁ⱼ C₁ⱼ | Direct · Expand row one | math.js → det3x3, computation.js → cofactorExpansion, determinantSteps | Delete a row and a column, use ad − bc, apply the sign, then multiply by the entry in row one. |
| 2.4, Unit 2 | Transpose, adjugate and inverse | 2.3–2.4 p. 20 and Unit 2 pp. 6–8, 12 | adj(H) = Cᵀ, H⁻¹ = Cᵀ/det H | Direct · Formula and inverse | computation.js → cofactorExpansion, math.js → invert3x3, getHomography | Transpose the cofactor matrix and divide by the determinant. The walkthrough uses pixel H. The engine uses the formula in a better-scaled frame and restores pixel units. |
| Unit 2 | Linear transformation, identity and dilation | 22–23 | T(x) = Mx, M = I₂ or 2I₂ | Direct · Classroom example | computation.js → classroomTransform, math.js → multiply | The vector (2, 1) stays fixed or becomes (4, 2). These controls leave my crop untouched. |
| Unit 2 | Rotation and reflection on ℝ² | 24 | R₉₀(x,y) = (−y,x), Fₓ(x,y) = (x,−y) | Direct · Classroom example | computation.js → classroomTransform, math-view.js → renderOperator | With y pointing up, a counterclockwise quarter-turn gives (−1, 2) and reflection in the x-axis gives (2, −1). |

## Audit findings and limits

The previous walkthrough already showed genuine row operations, a triangular result and two inverse products. It omitted the pin arithmetic and cofactor expansion. It put the Jacobian beside course topics without a separate scope label. No explicit assertion that the instructor taught projective geometry was found. The revised sequence gives the classroom method first and identifies the following extensions where they enter.

| Classification | Computation | Source function | Why it belongs here |
| --- | --- | --- | --- |
| Advanced | Cross products, convexity, thickness and sample limits | geometry.js → validateQuad, documentDestination | Reject crossed or unusable selections before solving. |
| Advanced | Normalization p′ = (√2/d)(p − c), scaled partial pivoting, residual checks | math.js → normalize, solveGauss, checkMapping | Keep coefficient magnitudes comparable, avoid dividing by tiny relative pivots and check the result. Lesson 1.2 p. 33 describes a unit vector, which is a different operation. |
| Advanced | Homography, homogeneous coordinates, (u,v) = (a/w,b/w) | math.js → getHomography, transformPoint | A 3 × 3 product followed by division can undo perspective. Lesson 2.2 p. 8 on homogeneous **systems** concerns Ax = 0. |
| Advanced | Inverse pixel mapping and bilinear interpolation | image-processing.js → warp, bilinearSample | Every destination pixel needs a source color. The four-neighbor blend differs from the polynomial interpolation example in Lesson 2.1 pp. 62–65. |
| Advanced | Local Jacobian J at the mean of the pins | math.js → basisAt, ui.js → drawBasisDiagram | The two arrows describe small local changes. They can vary across the photo. |
| Unnecessary | Additional solution methods or unrelated exercises | No rectification call | Gauss–Jordan (2.1 pp. 54–61), Cramer's Rule (Unit 2 pp. 8–12), subspace exercises (pp. 13–20) and eigenvalue exercises (pp. 29–32) are taught topics. The current correction needs none of these additional demonstrations. |

See [Mathematics](MATHEMATICS.md) for small worked examples and the numerical details. The [math tests](../tests/math.test.js) independently replay the recorded operations, check the course REF and compare the cofactor calculation with Unit 2 Example 4. The [browser checks](../tests/browser.html) cover changing pins, clearing stale results and keeping classroom controls independent of the image.
