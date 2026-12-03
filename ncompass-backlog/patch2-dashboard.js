const fs = require("fs");
const P = "dashboard.html";
let h = fs.readFileSync(P, "utf8");
const WI = "https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_workitems/edit/";
const link = id => '<a href="' + WI + id + '">' + id + "</a>";

const anchor = `          <tr>
            <td class="c-id">${link(19760)}</td>`;

const rows =
`          <tr>
            <td class="c-id">${link(18617)}</td>
            <td class="c-title">Postles Product Enquiry Speed Issues
              <span class="why">The enquiry SQL is not a stored procedure to swap but ~350 lines of VB string building in <code>frmProductEnquiry.DoSearch_AfterAliasing</code>, driven by a matrix of form checkboxes &mdash; the SQL on the card is one rendered instance of it. The proposed rewrite is also <strong>not result-equivalent at the result cap</strong>: it moves TOP inside each UNION branch and reorders, so past the maximum-results limit a different set of rows survives, which is a behaviour change somebody must sign off. Neither the speed-up nor the equivalence can be shown from the repo &mdash; there is no seeded customer database at Postles scale. A second copy of the same match logic in <code>ProductEnquiryBuilder.vb</code> serves the WebUI, so changing one and not the other would split the two enquiry paths.</span>
            </td>
            <td class="c-tier"><span class="chip chip-parked">Parked</span></td>
          </tr>
          <tr>
            <td class="c-id">${link(19742)}</td>
            <td class="c-title">Reliant - Carrier Collections API Support Review
              <span class="why">A review of third-party carrier API documentation that is not in the repository, and the deliverables are child cards plus a knowledge base page rather than a pull request &mdash; the same shape as ${link(17609)}. The children it produces may well be automatable once somebody has written them.</span>
            </td>
            <td class="c-tier"><span class="chip chip-parked">Parked</span></td>
          </tr>
`;

if (h.indexOf(anchor) === -1) {
  console.log("ANCHOR NOT FOUND");
} else {
  h = h.replace(anchor, rows + anchor);
  fs.writeFileSync(P, h);
  console.log("added 18617 and 19742; size=" + fs.statSync(P).size);
}
