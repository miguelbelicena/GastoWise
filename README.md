# GastoWise (ASP.NET Core MVC)

Personal expense tracker converted from the HTML prototype. C#, .NET 8, EF Core, SQL Server LocalDB, ASP.NET Core Identity.

## Run it in Visual Studio Community

1. Install the **ASP.NET and web development** workload (it includes SQL Server LocalDB).
2. Open the `GastoWise` folder: **File > Open > Project/Solution**, choose `GastoWise.csproj`. Visual Studio restores the NuGet packages.
3. Open **Tools > NuGet Package Manager > Package Manager Console** and run:
   ```
   Add-Migration InitialCreate
   Update-Database
   ```
4. Press **F5**. Register an account. With `GastoWise:SeedDemoData` set to `true` in `appsettings.json`, new accounts get three months of sample data so every chart and insight has content. Set it to `false` for a clean account.

If you use Visual Studio 2026 or the .NET 10 SDK, change `TargetFramework` to `net10.0` and the package versions to `10.0.*`.

## Folder map

| Folder | Contents |
|---|---|
| `Models` | `ApplicationUser`, `Category`, `Transaction`, `Budget`, `TransactionType` |
| `Data` | `ApplicationDbContext` (precision, indexes, 12 seeded categories), `DemoData` |
| `Services` | `AnalyticsService` (totals, budgets, alerts, insights), helpers |
| `Controllers` | Account, Home (dashboard), Transactions, Budgets, Categories |
| `Views` | `_Layout`, partials (`_MonthPicker`, `_Alerts`, `_Doughnut`), one folder per controller |
| `wwwroot` | `css/site.css` (prototype styles), `js/site.js` |

## Where each backlog item lives

| Sprint | PBIs covered | Where |
|---|---|---|
| 2 | Registration, login/logout, access control, layout, CSRF, schema | `AccountController`, global filters in `Program.cs`, `_Layout.cshtml`, `ApplicationDbContext` |
| 3 | Record, history, filter, paginate, edit/delete, custom categories | `TransactionsController`, `CategoriesController` |
| 4 | Set budget, track remaining, summary, alerts, remove | `BudgetsController`, `AnalyticsService.GetBudgetOverviewAsync` |
| 5 | Summary, category chart, month selection, recent, empty states | `HomeController`, `_Doughnut.cshtml`, `_MonthPicker.cshtml` |
| 6-7 | Top category, rise, repeated overspending, unusual, ranking (max 3) | `AnalyticsService.GetInsightsAsync` |
| 8 | SQL injection, XSS, error handling | EF Core LINQ only, Razor encoding (no `Html.Raw`), `UseExceptionHandler` |

## Not built yet (still to do in Sprints 6 to 8)

- Six-month trend chart, summary statistics, and category comparison table (Reports page).
- Separate start and end date filters. The month picker narrows the list, and category and type filters sit on top of it.
- The security tests, documentation, and demo script from Sprint 8.

## Notes

- The doughnut chart is drawn as SVG exactly as in the prototype, with no JavaScript library. The backlog wording says Chart.js. Either keep the SVG and reword the criterion, or switch to Chart.js when you add the Reports charts.
- Every query filters by the signed-in user's Id. Another user's record returns 404.
