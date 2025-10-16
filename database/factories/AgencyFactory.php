<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Agency>
 */
class AgencyFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => $this->faker->company(),
            'email' => $this->faker->unique()->safeEmail(),
            'phone' => '07' . $this->faker->numerify('########'),
            'telephone' => $this->faker->optional()->numerify('########'),
            'fax' => $this->faker->optional()->numerify('########'),
            'address' => $this->faker->address(),
            'license_number' => $this->faker->unique()->numerify('LIC-####'),
            'wallet_balance' => $this->faker->randomFloat(2, 0, 1000000),
            'status' => $this->faker->randomElement(['pending', 'approved', 'suspended']),
        ];
    }
}
