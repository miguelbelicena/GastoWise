using System.ComponentModel.DataAnnotations;

namespace GastoWise.Models;

public class Transaction
{
    public int Id { get; set; }

    public string UserId { get; set; } = "";
    public ApplicationUser? User { get; set; }

    public int CategoryId { get; set; }
    public Category? Category { get; set; }

    public TransactionType Type { get; set; }

    public decimal Amount { get; set; }

    public DateTime Date { get; set; }

    [StringLength(100)]
    public string? Description { get; set; }
}
