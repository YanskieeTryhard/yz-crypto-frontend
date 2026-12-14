<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    public function index()
    {
        return response()->json(
            Product::all(),
            200
        );
    }

    public function store(Request $request)
    {
    $product = Product::create([
        'nama_produk' => $request->nama_produk,
        'harga'       => $request->harga,
        'stok'        => $request->stok,
        'deskripsi'   => $request->deskripsi,
        'foto'        => $request->foto,
        'audio'       => $request->audio,
        'video'       => $request->video,
    ]);

    return response()->json(
        $product,
        201
    );
    }

    public function show($id)
    {
        $product = Product::findOrFail($id);

        return response()->json(
            $product,
            200
        );
    }

    public function update(Request $request, $id)
    {
    $product = Product::findOrFail($id);

    $product->update([
        'nama_produk' => $request->nama_produk,
        'harga'       => $request->harga,
        'stok'        => $request->stok,
        'deskripsi'   => $request->deskripsi,
        'foto'        => $request->foto,
        'audio'       => $request->audio,
        'video'       => $request->video,
    ]);

    return response()->json([
        'message' => 'Berhasil Update',
        'data'    => $product,
    ], 200);
    }

    public function destroy($id)
    {
        $product = Product::findOrFail($id);

        $product->delete();

        return response()->json([
            'message' => 'Berhasil Hapus',
        ], 200);
    }
}