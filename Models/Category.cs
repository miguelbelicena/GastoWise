using System.ComponentModel.DataAnnotations;

namespace GastoWise.Models;

public class Category
{
    public int Id { get; set; }

    [Required, StringLength(50)]
    public string Name { get; set; } = "";

    public TransactionType Type { get; set; }

    /// <summary>Null means a system default category shared by everyone.</summary>
    public string? UserId { get; set; }
    public ApplicationUser? User { get; set; }

    public bool IsSystem => UserId == null;
}
