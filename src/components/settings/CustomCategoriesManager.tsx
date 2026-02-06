import { useState } from "react";
import { Plus, Trash2, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useCustomCategories } from "@/hooks/useCustomCategories";
import { CUSTOM_CATEGORY_COLORS, PRESET_CATEGORIES } from "@/lib/categories";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function CustomCategoriesManager() {
  const { customCategories, addCustomCategory, deleteCustomCategory, loading } = useCustomCategories();
  const [isOpen, setIsOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [selectedColor, setSelectedColor] = useState("slate");
  const [isAdding, setIsAdding] = useState(false);

  const handleAdd = async () => {
    if (!newName.trim()) {
      toast.error("Please enter a category name");
      return;
    }

    // Check if name already exists in preset or custom
    const presetNames = PRESET_CATEGORIES.map(c => c.value.toLowerCase());
    const customNames = customCategories.map(c => c.name.toLowerCase());
    
    if (presetNames.includes(newName.trim().toLowerCase())) {
      toast.error("This category already exists as a preset");
      return;
    }
    
    if (customNames.includes(newName.trim().toLowerCase())) {
      toast.error("You already have this custom category");
      return;
    }

    setIsAdding(true);
    const result = await addCustomCategory(newName.trim(), selectedColor, "Tag");
    setIsAdding(false);

    if (result) {
      toast.success("Category added!");
      setNewName("");
      setSelectedColor("slate");
      setIsOpen(false);
    } else {
      toast.error("Failed to add category");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    const success = await deleteCustomCategory(id);
    if (success) {
      toast.success(`"${name}" deleted`);
    } else {
      toast.error("Failed to delete category");
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-muted animate-pulse rounded" />
        <div className="h-8 bg-muted animate-pulse rounded" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-medium">Custom Categories</h3>
          <p className="text-sm text-muted-foreground">
            Add your own categories for gratitude entries
          </p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline" className="gap-2">
              <Plus className="w-4 h-4" />
              Add
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Custom Category</DialogTitle>
              <DialogDescription>
                Create a new category for your gratitude entries
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Category Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., Travel Adventures"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  maxLength={30}
                />
              </div>
              <div className="space-y-2">
                <Label>Color</Label>
                <div className="flex flex-wrap gap-2">
                  {CUSTOM_CATEGORY_COLORS.map((color) => (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => setSelectedColor(color.name)}
                      className={cn(
                        "w-8 h-8 rounded-full border-2 transition-all",
                        selectedColor === color.name
                          ? "border-foreground scale-110"
                          : "border-transparent"
                      )}
                      style={{ backgroundColor: color.hex }}
                      title={color.name}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAdd} disabled={isAdding || !newName.trim()}>
                {isAdding ? "Adding..." : "Add Category"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Preset categories info */}
      <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
        <p className="text-sm text-muted-foreground">
          <strong>{PRESET_CATEGORIES.length} preset categories</strong> are always available: 
          {" "}{PRESET_CATEGORIES.slice(0, 4).map(c => c.value).join(", ")}, and more.
        </p>
      </div>

      {/* Custom categories list */}
      {customCategories.length > 0 ? (
        <div className="space-y-2">
          {customCategories.map((cat) => {
            const colorConfig = CUSTOM_CATEGORY_COLORS.find(c => c.name === cat.color);
            return (
              <div
                key={cat.id}
                className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/30"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: colorConfig?.hex || "#64748b" }}
                  >
                    <Tag className="w-3 h-3 text-white" />
                  </div>
                  <span className="font-medium">{cat.name}</span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={() => handleDelete(cat.id, cat.name)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-4">
          No custom categories yet. Add one to personalize your experience!
        </p>
      )}
    </div>
  );
}
