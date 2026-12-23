# MATH 018 Long Examination 2 report guide

Use this as a planning and verification guide for the group's own PDF. It follows the supplied MATH 018 LE2 brief, sections II–VIII. The project applies linear algebra to image transformation. The key result is a reproducible mapping from a photographed quadrilateral to a rectangular raster.

## Evidence for the rubric

| Criterion | Points | What the group can demonstrate |
| --- | ---: | --- |
| Mathematical accuracy and understanding | 25 | Derive two equations per pair, explain normalization and partial pivoting, then verify H, H⁻¹ and the residuals. |
| Program functionality | 20 | Correct a sample and an uploaded page. Demonstrate invalid geometry, recovery, current-document exports and OCR failure handling. |
| Application and creativity | 20 | Connect a practical scanning problem with the inverse grid, the local derivative and the actual intermediate matrices. |
| Code quality and organization | 15 | Trace one edit through the controller, state, geometry, solver and pixel sampler. Explain why an old worker cannot replace a new document's text. |
| Project documentation | 20 | Supply the required sections, actual screenshots, two explained computations, limitations and acknowledged references. |

## Required PDF sections

1. **Title page.** Include Perspectra, the course, examination and all verified member names. Confirm the official list and describe only actual contributions.
2. **Introduction.** Explain how perspective distorts a flat page and how four point correspondences constrain the correction.
3. **Objectives.** State measurable goals such as accurate corner mapping, a readable calculation trace and a clean export.
4. **Mathematical concepts.** Use the [derivation](MATHEMATICS.md) to explain the 3 × 3 matrix up to scale, the 8 × 9 augmented system, elimination, back-substitution, determinant and inverse. Multiplication is linear in homogeneous coordinates. Division by w usually makes the Cartesian map nonlinear.
5. **Methodology.** Follow the [data flow](ARCHITECTURE.md). Describe both directions of the map, the bilinear weights and the separation between display pixels and processing pixels. Explain why recognition is independent of the geometric solve.
6. **Program demonstration.** Capture the actual application and label each input and output. Use the suggested sequence below.
7. **Sample computations.** Work through at least two cases. Reproduce the numbers below using Math Explorer and save each full report before changing pins.
8. **Conclusion.** Compare expected with observed results and state what the group learned. Include real limitations and any remaining testing gaps.
9. **References.** Cite the materials actually used, the pinned OCR distribution and any borrowed images. Explain AI assistance honestly. Every member should be able to explain the submitted implementation.

## Suggested screenshot sequence

- Studio with the original pins, projected grid, corrected sample and destination size visible.
- Math Explorer with the corner pairs from step 1. In step 2, expand **Equations and augmented matrix** and **All row operations and back-substitution**. Capture the original system and one highlighted elimination with enough of the matrix to verify it.
- Final H, H⁻¹ and determinant from step 3. Expand **Determinant, inverse and numerical checks** for the four corner errors. Open **Map a document corner** to find the advanced Jacobian diagram and annotate its source anchor.
- Original and corrected previews in step 4, including the output size for the same selection.
- A crossed or overlapping selection with exports disabled, followed by Reset and the repaired output.
- Quality Analyzer with raw measurements and the OCR editor with an actual corrected transcription. Use a non-sensitive image. Check report filenames before sharing.

## Computation 1 · Built-in projected page

Choose **Load sample** and open Math Explorer. The generated source is 480 × 360. Its pins in clockwise order are (95,55), (375,35), (425,315), (50,295). The longer horizontal edge has length √(375² + 20²) ≈ 375.53. The longer vertical edge has length √(50² + 280²) ≈ 284.43. Round each span and add one pixel center. The output is 377 × 285, ending at (376,284).

The source centroid is ((95 + 375 + 425 + 50)/4, (55 + 35 + 315 + 295)/4) = (236.25,175). Each normalization translates its own centroid to zero and scales the mean distance to √2. For each normalized pair, the first equation is x h1 + y h2 + h3 − xu h7 − yu h8 = u. The second uses h4, h5, h6 and v. Pivot, eliminate and back-substitute, then undo the normalization. The measured H is shown here to nine decimal places.

```text
[ 1.240193335  0.232536250  -130.607860586 ]
[ 0.089367997  1.251151954   -77.303317168 ]
[ 0.000489903  0.001119962     0.688267033 ]
```

With the full report values, det(H) = 1.2192087915982692. Multiplying (236.25,175,1)ᵀ and dividing by w gives (203.0816586,162.7614640). The maximum forward and inverse corner errors were about 5.89 × 10⁻¹⁴ and 1.14 × 10⁻¹³ px. Small corner residuals verify the numerical solution for those pins. They cannot establish the accuracy of manual placement.

## Computation 2 · Perspective with a zero bottom-right coefficient

On the sample, open **Coordinates**. Enter (10,10), (20,10), (20,30), (10,20) in order and apply. This deliberately small region demonstrates the geometry. The longer horizontal span is √200 and the longer vertical span is 20. The output therefore has 15 columns and 21 rows.

An exact representative and its Cartesian map are

```text
    [ 28   0  −280 ]
K = [  0  20  −200 ]     u = 28 − 280/x
    [  1   0     0 ]     v = 20(y − 10)/x
```

Substitution sends the four pins to (0,0), (14,0), (14,20), (0,20). The denominator x stays between 10 and 20 across the crop. Even with K33 = 0, det(K) = 20 × 280 = 5600 and the inverse exists. The app uses H ≈ K/15 because the centroid has x = 15. Thus det(H) ≈ 5600/15³ ≈ 1.659259259.

For destination (7,6), solve 7 = 28 − 280/x and 6 = 20(y − 10)/x. This gives x = 40/3 and y = 14. The [independent pixel test](../tests/processing.test.js) uses a 31 × 31 color ramp with RGB = (3x,3y,100). Weights 2/3 and 1/3 on the neighboring red samples give 39 × 2/3 + 42 × 1/3 = 40. The tested output is (40,42,100,255). The sample photograph uses different pixel colors. From `Perspectra/`, run `node --test --test-name-pattern="perspective warp" tests/processing.test.js` for the ramp check.

## References and submission

- [Gilbert Strang, MIT OpenCourseWare, Elimination with matrices](https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/resources/lecture-2-elimination-with-matrices/) provides background on matrix elimination.
- [OpenCV, Basic concepts of the homography](https://docs.opencv.org/4.x/d9/dab/tutorial_homography.html) explains planar correspondences, projective scale and perspective correction. Perspectra implements its own solver and sampler.
- [Tesseract.js 6.0.1 API](https://github.com/naptha/tesseract.js/blob/v6.0.1/docs/api.md), [local notices](../vendor/tesseract/NOTICE.md) and [dependency list](../../README.md#dependencies) document the worker, core and English model. The project includes a local startup callback.
- [Calibration sources](QUALITY.md#calibration-and-verification) identify the development photographs. The estimates are heuristic. See [testing](TESTING.md) for limitations including OCR errors on mathematical symbols and untested devices.

Include the complete source tree, vendor assets and notices, a short [run guide](../../README.md#run) and the finished group PDF in the accessible submission folder. Verify the shared link works for the instructor. Section VII specifies **20 December 2026** as the deadline and **one designated member** to submit the folder link through Google Classroom. Other members must not turn in separate copies.
