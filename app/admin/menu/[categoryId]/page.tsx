import CategoryItemsView from "./CategoryItemsView";

export default function CategoryItemsPage({ params }: { params: { categoryId: string } }) {
  return <CategoryItemsView categoryId={params.categoryId} />;
}
