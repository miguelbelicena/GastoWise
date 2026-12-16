namespace GastoWise.Models;

public class Budget
{
    public int Id { get; set; }

    public string UserId { get; set; } = "";
    public ApplicationUser? User { get; set; }

    public int CategoryId { get; set; }
    public Category? Category { get; set; }

    /// <summary>Always the first day of the month at midnight.</summary>
    public DateTime Month { get; set; }

    public decimal Limit { get; set; }
}
