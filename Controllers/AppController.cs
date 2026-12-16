using System.Globalization;
using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;

namespace GastoWise.Controllers;

public abstract class AppController : Controller
{
    /// <summary>The signed-in user's Id. Every query filters by this value.</summary>
    protected string UserId =>
        User.FindFirstValue(ClaimTypes.NameIdentifier) ?? throw new InvalidOperationException("No signed-in user.");

    /// <summary>
    /// Reads "yyyy-MM" from the URL. Missing, malformed, or out-of-range values fall back to the current month.
    /// The result is also stored in ViewData so the layout can carry it through the navigation links.
    /// </summary>
    protected DateTime SetMonth(string? month)
    {
        var today = DateTime.Today;
        var result = new DateTime(today.Year, today.Month, 1);

        if (!string.IsNullOrWhiteSpace(month)
            && DateTime.TryParseExact(month, "yyyy-MM", CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed)
            && parsed.Year >= 2000 && parsed.Year <= today.Year + 1)
        {
            result = parsed;
        }

        ViewData["Month"] = result.ToString("yyyy-MM");
        return result;
    }
}
