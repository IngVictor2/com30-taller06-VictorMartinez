export interface Producto {
  id: number;
  title: string;
  price: number;
  stock: number;
}

export interface ListaProductos {
  products: Producto[];
  total: number;
  skip: number;
  limit: number;
}

export interface NuevoProducto {
  title: string;
  price: number;
  stock: number;
}
