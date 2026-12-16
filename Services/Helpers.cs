using System.Globalization;
using System.Security.Claims;
using GastoWise.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace GastoWise.Services;

public static class Money
{
    /// <summary>1500 becomes "₱1,500.00".</summary>
    public static string Peso(decimal amount) => "₱" + amount.ToString("N2", CultureInfo.InvariantCulture);

    public static (string Whole, string Cents) Split(decimal amount)
    {
        var formatted = Peso(amount);
        var dot = formatted.LastIndexOf('.');
        return dot >= 0 ? (formatted[..dot], formatted[dot..]) : (formatted, "");
    }
}

public static class Initials
{
    public static string From(string? fullName)
    {
        if (string.IsNullOrWhiteSpace(fullName)) return "?";
        var parts = fullName.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        var text = parts.Length == 1 ? parts[0][..1] : parts[0][..1] + parts[^1][..1];
        return text.ToUpperInvariant();
    }
}

public class AppClaimsFactory : UserClaimsPrincipalFactory<ApplicationUser>
{
    public AppClaimsFactory(UserManager<ApplicationUser> userManager, IOptions<IdentityOptions> options)
        : base(userManager, options) { }

    protected override async Task<ClaimsIdentity> GenerateClaimsAsync(ApplicationUser user)
    {
        var identity = await base.GenerateClaimsAsync(user);
        identity.AddClaim(new Claim("full_name", user.FullName));
        identity.AddClaim(new Claim("dark_mode", user.DarkMode ? "1" : "0"));
        return identity;
    }
}

public record CategoryIconModel(string? Name, TransactionType Type = TransactionType.Expense);

public static class CategoryVisuals
{
    public static string FirstName(string? fullName)
    {
        if (string.IsNullOrWhiteSpace(fullName)) return "there";
        var parts = fullName.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        return parts.Length > 0 ? parts[0] : "there";
    }

    public static string Greeting(string? fullName, DateTime localNow) =>
        $"Kamusta, {FirstName(fullName)}!";

    public static string IconKey(string? categoryName) => categoryName?.Trim().ToLowerInvariant() switch
    {
        "food" or "groceries" or "dining" => "food",
        "transport" or "commute" or "travel" => "transport",
        "bills" or "utilities" => "bills",
        "shopping" => "shopping",
        "health" or "medical" => "health",
        "entertainment" or "movies" => "entertainment",
        "education" or "school" => "education",
        "salary" => "salary",
        "allowance" => "allowance",
        "business" => "business",
        _ => "other"
    };
}
