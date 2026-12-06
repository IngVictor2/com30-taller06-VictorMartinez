export interface ProductoInventario {
  id: number;
  title: string;
  price: number;
  stock: number;
}

export interface ListaProductos {
  products: ProductoInventario[];
  total: number;
  skip: number;
  limit: number;
}
